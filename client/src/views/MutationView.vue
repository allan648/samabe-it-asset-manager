<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../services/api';
import { formatRelativeTime } from '../utils/formatters';
import { useTechnician } from '../composables/useTechnician';
import { useToast } from '../composables/useToast';
import StatusBadge from '../components/common/StatusBadge.vue';

const route = useRoute();
const { state: techState } = useTechnician();
const { showToast } = useToast();

const loading = ref(true);
const submitting = ref(false);
const devices = ref([]);
const rooms = ref([]);
const mutations = ref([]);
const historySearch = ref('');

const roomFilterInput = ref('');
const showConfirmation = ref(false);
const confirmationMessage = ref('');

const form = reactive({
  from_room_id: '',
  device_id: '',
  to_room_id: '',
  swap_mode: false,
  swap_device_id: '',
  reason: 'Tukar Unit Tamu',
  notes: '',
  lynk_synced: true
});

const reasonOptions = [
  'Tukar Unit Tamu',
  'Renovasi Building Suites',
  'Perbaikan',
  'Stok Gudang IT'
];

async function loadData() {
  loading.value = true;
  try {
    const [devRes, roomRes, mutRes] = await Promise.all([
      api.getDevices(),
      api.getRooms(),
      api.getMutations()
    ]);
    devices.value = devRes.devices || [];
    rooms.value = roomRes.rooms || [];
    mutations.value = mutRes.mutations || [];

    const queryDevId = route.query.deviceId ? Number(route.query.deviceId) : null;
    const queryDev = queryDevId ? devices.value.find((d) => d.id === queryDevId) : null;

    if (queryDev) {
      form.from_room_id = queryDev.room_id;
      form.device_id = queryDev.id;
    } else if (!form.from_room_id || !rooms.value.some((r) => r.id === form.from_room_id)) {
      const firstRoomWithDevice = rooms.value.find((r) =>
        devices.value.some((d) => d.room_id === r.id)
      );
      form.from_room_id = (firstRoomWithDevice || rooms.value[0])?.id || '';
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);

const originRoom = computed(() => {
  return rooms.value.find((r) => r.id === form.from_room_id) || null;
});

const originRoomDevices = computed(() => {
  if (!form.from_room_id) return [];
  return devices.value.filter((d) => d.room_id === form.from_room_id);
});

watch(
  [() => form.from_room_id, originRoomDevices],
  () => {
    const valid = originRoomDevices.value.some((d) => d.id === Number(form.device_id));
    if (!valid) {
      form.device_id = originRoomDevices.value[0]?.id || '';
    }
  },
  { immediate: true }
);

const selectedDevice = computed(() => {
  return originRoomDevices.value.find((d) => d.id === Number(form.device_id)) || null;
});

const destinationOptions = computed(() => {
  const originId = originRoom.value?.id;
  const q = roomFilterInput.value.trim().toLowerCase();
  return rooms.value.filter((r) => {
    if (r.id === originId) return false;
    if (!q) return true;
    return r.name.toLowerCase().includes(q) || r.area.toLowerCase().includes(q);
  });
});

watch(
  [originRoom, destinationOptions],
  () => {
    const valid = destinationOptions.value.some((r) => r.id === form.to_room_id);
    if (!valid && destinationOptions.value.length > 0) {
      form.to_room_id = destinationOptions.value[0].id;
    }
  },
  { immediate: true }
);

const destinationRoom = computed(() => {
  return rooms.value.find((r) => r.id === form.to_room_id) || null;
});

const destinationRoomDevices = computed(() => {
  if (!destinationRoom.value) return [];
  return devices.value.filter((d) => d.room_id === destinationRoom.value.id);
});

watch(
  [() => form.swap_mode, destinationRoomDevices],
  () => {
    if (!form.swap_mode) {
      form.swap_device_id = '';
      return;
    }
    if (destinationRoomDevices.value.length > 0) {
      const sameCategory = destinationRoomDevices.value.find(
        (d) => d.category === selectedDevice.value?.category
      );
      form.swap_device_id = (sameCategory || destinationRoomDevices.value[0]).id;
    } else {
      form.swap_device_id = '';
    }
  }
);

const filteredMutations = computed(() => {
  const q = historySearch.value.trim().toLowerCase();
  if (!q) return mutations.value;
  return mutations.value.filter(
    (m) =>
      m.device_name.toLowerCase().includes(q) ||
      m.from_room_name.toLowerCase().includes(q) ||
      m.to_room_name.toLowerCase().includes(q) ||
      m.reason.toLowerCase().includes(q)
  );
});

async function handleSubmit() {
  if (!form.from_room_id || !form.device_id || !form.to_room_id) {
    showToast('Pilih room asal, barang, dan room tujuan terlebih dahulu.', 'error');
    return;
  }

  submitting.value = true;
  try {
    const res = await api.createMutation({
      device_id: Number(form.device_id),
      to_room_id: form.to_room_id,
      swap_device_id: form.swap_mode && form.swap_device_id ? Number(form.swap_device_id) : null,
      reason: form.reason,
      notes: form.notes,
      lynk_synced: form.lynk_synced,
      technician: techState.activeTechnician.name
    });

    confirmationMessage.value = res.message;
    showConfirmation.value = true;
    form.notes = '';
    form.swap_mode = false;
    roomFilterInput.value = '';
    showToast(res.message, 'success');
    await loadData();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div>
      <div class="text-label-sm font-label-sm text-secondary tracking-wider mb-1">
        FORMULIR PERPINDAHAN ASET
      </div>
      <h2 class="text-headline-md lg:text-headline-lg font-headline-lg text-on-surface">
        Mutasi &amp; Pertukaran Antar-Kamar
      </h2>
    </div>

    <!-- Two-Column Layout -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <!-- Left / Main Form (2/3 width) -->
      <div class="lg:col-span-2 space-y-4">
        <form
          class="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 lg:p-6 shadow-sm space-y-5 lg:space-y-6"
          @submit.prevent="handleSubmit"
        >
          <!-- Step 1: Pilih Room Asal -->
          <section>
            <div class="flex items-center justify-between gap-2 mb-3">
              <div class="flex items-center gap-2.5">
                <span
                  class="w-6 h-6 rounded-full bg-secondary text-on-secondary text-label-sm font-label-sm flex items-center justify-center"
                >
                  1
                </span>
                <h3 class="text-title-md font-title-md text-on-surface">Pilih Room / Lokasi Asal</h3>
              </div>
              <span
                v-if="originRoom"
                class="font-label-sm text-label-sm text-secondary bg-secondary-container/60 px-2.5 py-0.5 rounded-full"
              >
                {{ originRoomDevices.length }} Barang
              </span>
            </div>

            <div>
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                Room / Storage / Area Asal
              </label>
              <select
                v-model="form.from_room_id"
                class="w-full h-11 px-3.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-colors"
              >
                <option v-for="room in rooms" :key="room.id" :value="room.id">
                  {{ room.name }} ({{ room.area }}) — {{ room.device_count || 0 }} Barang
                </option>
              </select>
            </div>
          </section>

          <hr class="border-outline-variant" />

          <!-- Step 2: Pilih Barang di Room Tersebut -->
          <section>
            <div class="flex items-center justify-between gap-2 mb-3">
              <div class="flex items-center gap-2.5">
                <span
                  class="w-6 h-6 rounded-full bg-secondary text-on-secondary text-label-sm font-label-sm flex items-center justify-center"
                >
                  2
                </span>
                <h3 class="text-title-md font-title-md text-on-surface">Pilih Barang yang Dipindahkan</h3>
              </div>
              <StatusBadge v-if="selectedDevice" :status="selectedDevice.condition" dot />
            </div>

            <div v-if="originRoomDevices.length > 0">
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                Barang di {{ originRoom?.name }}
              </label>
              <select
                v-model="form.device_id"
                class="w-full h-11 px-3.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-colors"
              >
                <option v-for="dev in originRoomDevices" :key="dev.id" :value="dev.id">
                  {{ dev.name }} — {{ dev.category }} ({{ dev.condition }})
                </option>
              </select>
            </div>

            <div
              v-else
              class="p-4 rounded-xl bg-surface-container-low border border-outline-variant text-body-sm text-on-surface-variant flex items-center gap-2"
            >
              <span class="material-symbols-outlined text-[18px]">info</span>
              <span>Tidak ada barang di {{ originRoom?.name || 'room ini' }}. Pilih room asal lain yang memiliki barang.</span>
            </div>
          </section>

          <hr class="border-outline-variant" />

          <!-- Step 3: Rute & Room Tujuan -->
          <section>
            <div class="flex items-center justify-between gap-2 mb-3">
              <div class="flex items-center gap-2.5">
                <span
                  class="w-6 h-6 rounded-full bg-secondary text-on-secondary text-label-sm font-label-sm flex items-center justify-center"
                >
                  3
                </span>
                <h3 class="text-title-md font-title-md text-on-surface">Room / Lokasi Tujuan</h3>
              </div>

              <button
                type="button"
                class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-label-sm border transition-colors"
                :class="
                  form.swap_mode
                    ? 'bg-secondary-container text-on-secondary-container border-secondary'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant'
                "
                @click="form.swap_mode = !form.swap_mode"
              >
                <span class="material-symbols-outlined text-[15px]">swap_horiz</span>
                <span>{{ form.swap_mode ? 'Mode Tukar 2 Arah: Aktif' : 'Aktifkan Tukar 2 Arah' }}</span>
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 lg:gap-4 items-center">
              <!-- Origin Card -->
              <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant">
                <div class="text-label-sm font-label-sm text-on-surface-variant mb-1">Kamar / Lokasi Asal</div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-title-md font-title-md text-on-surface">
                    {{ originRoom?.name || '—' }}
                  </span>
                  <StatusBadge v-if="originRoom" :status="originRoom.status" />
                </div>
                <div class="text-body-sm font-body-sm text-on-surface-variant mt-1">
                  {{ originRoom?.type || '' }} • {{ originRoom?.area || '' }}
                </div>
              </div>

              <!-- Arrow -->
              <div class="flex justify-center">
                <div
                  class="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-sm"
                >
                  <span class="material-symbols-outlined text-[20px] hidden md:inline">
                    arrow_forward
                  </span>
                  <span class="material-symbols-outlined text-[20px] md:hidden">
                    arrow_downward
                  </span>
                </div>
              </div>

              <!-- Destination Card -->
              <div class="p-4 rounded-xl bg-surface-container-lowest border border-secondary/40 space-y-2">
                <label class="block text-label-sm font-label-sm text-secondary">Kamar / Lokasi Tujuan</label>
                <div class="relative">
                  <span
                    class="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  >
                    meeting_room
                  </span>
                  <input
                    v-model="roomFilterInput"
                    type="text"
                    placeholder="Cari nama kamar / gudang..."
                    class="w-full h-10 pl-9 pr-3 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
                  />
                </div>
                <select
                  v-model="form.to_room_id"
                  class="w-full h-10 px-3 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
                >
                  <option v-for="room in destinationOptions" :key="room.id" :value="room.id">
                    {{ room.name }} ({{ room.status }})
                  </option>
                </select>
              </div>
            </div>

            <!-- Optional Swap Target Device Picker -->
            <div
              v-if="form.swap_mode"
              class="mt-4 p-4 rounded-xl bg-secondary-container/20 border border-secondary/30 space-y-2"
            >
              <label class="block text-label-md font-label-md text-on-secondary-container">
                Pilih Barang dari {{ destinationRoom?.name }} untuk Ditukar Balik ke {{ originRoom?.name }}
              </label>
              <select
                v-if="destinationRoomDevices.length > 0"
                v-model="form.swap_device_id"
                class="w-full h-10 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              >
                <option v-for="d in destinationRoomDevices" :key="d.id" :value="d.id">
                  {{ d.name }} — {{ d.category }} ({{ d.condition }})
                </option>
              </select>
              <p v-else class="text-body-sm text-on-surface-variant">
                Belum ada barang di {{ destinationRoom?.name }} untuk ditukar balik.
              </p>
            </div>
          </section>

          <hr class="border-outline-variant" />

          <!-- Step 4: Alasan Pemindahan -->
          <section class="space-y-3">
            <div class="flex items-center gap-2.5">
              <span
                class="w-6 h-6 rounded-full bg-secondary text-on-secondary text-label-sm font-label-sm flex items-center justify-center"
              >
                4
              </span>
              <h3 class="text-title-md font-title-md text-on-surface">Alasan Pemindahan</h3>
            </div>

            <div class="flex flex-wrap gap-2.5">
              <button
                v-for="reason in reasonOptions"
                :key="reason"
                type="button"
                class="px-4 py-2 rounded-full text-label-md font-label-md border transition-all active:scale-95"
                :class="
                  form.reason === reason
                    ? 'bg-secondary text-on-secondary border-secondary'
                    : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:bg-surface-container-low'
                "
                @click="form.reason = reason"
              >
                {{ reason }}
              </button>
            </div>

            <div>
              <input
                v-model="form.notes"
                type="text"
                placeholder="Catatan tambahan (opsional)..."
                class="w-full h-10 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              />
            </div>
          </section>

          <hr class="border-outline-variant" />

          <!-- Toggle Switch: LYNK Cloud -->
          <section
            class="flex items-center justify-between gap-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant"
          >
            <div>
              <div class="text-label-lg font-label-lg text-on-surface">
                Sinkronisasi Ulang Samsung LYNK Cloud Selesai
              </div>
              <div class="text-body-sm font-body-sm text-on-surface-variant mt-0.5">
                Pastikan profil kamar tujuan telah diperbarui pada server Hospitality TV sebelum menyimpan.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="form.lynk_synced"
              class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-secondary/30"
              :class="form.lynk_synced ? 'bg-secondary' : 'bg-outline-variant'"
              @click="form.lynk_synced = !form.lynk_synced"
            >
              <span
                class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-on-secondary shadow transition duration-200 ease-in-out"
                :class="form.lynk_synced ? 'translate-x-5' : 'translate-x-0'"
              ></span>
            </button>
          </section>

          <!-- Submit Button -->
          <div class="pt-1 flex items-center justify-end gap-3">
            <button
              type="submit"
              :disabled="submitting || loading || !form.device_id || !form.to_room_id"
              class="w-full sm:w-auto h-12 sm:h-11 px-6 rounded-lg bg-secondary text-on-secondary text-label-lg font-label-lg hover:opacity-95 active:scale-[0.98] disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <span class="material-symbols-outlined text-[20px]">check_circle</span>
              <span>{{ submitting ? 'Menyimpan...' : 'Simpan & Perbarui Lokasi' }}</span>
            </button>
          </div>
        </form>

        <!-- Confirmation Banner -->
        <div
          v-if="showConfirmation"
          class="p-4 rounded-xl bg-secondary-container text-on-secondary-container border border-secondary/30 flex items-center justify-between gap-3"
        >
          <div class="flex items-center gap-2.5">
            <span class="material-symbols-outlined text-[20px]">task_alt</span>
            <span class="text-label-lg font-label-lg">{{ confirmationMessage }}</span>
          </div>
          <button
            type="button"
            class="text-label-md font-label-md underline shrink-0"
            @click="showConfirmation = false"
          >
            Tutup
          </button>
        </div>
      </div>

      <!-- Right Column (1/3 width): Live Summary Preview + Recent Transfer Log -->
      <div class="lg:col-span-1 space-y-6">
        <!-- Summary Preview Card -->
        <div class="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <span class="text-label-sm font-label-sm text-on-surface-variant">RINGKASAN BARANG</span>
            <span
              class="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-label-sm font-label-sm"
            >
              Siap Mutasi
            </span>
          </div>

          <div class="flex items-start gap-3.5 mb-4">
            <div
              class="w-11 h-11 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-center text-secondary shrink-0"
            >
              <span class="material-symbols-outlined text-[24px]">
                {{ selectedDevice?.icon || 'devices' }}
              </span>
            </div>
            <div class="min-w-0">
              <h3 class="text-title-md font-title-md text-on-surface truncate">
                {{ selectedDevice?.name || 'Pilih Barang' }}
              </h3>
              <div class="text-body-sm text-on-surface-variant mt-0.5">
                {{ selectedDevice ? selectedDevice.category : '—' }}
              </div>
            </div>
          </div>

          <div class="space-y-2.5 pt-3 border-t border-outline-variant text-body-sm">
            <div class="flex justify-between gap-2">
              <span class="text-on-surface-variant">Lokasi Saat Ini</span>
              <span class="font-semibold text-on-surface text-right">
                {{ originRoom ? `${originRoom.name} (${originRoom.status})` : '—' }}
              </span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-on-surface-variant">Lokasi Tujuan</span>
              <span class="font-semibold text-secondary text-right">
                {{ destinationRoom ? `${destinationRoom.name} (${destinationRoom.status})` : '—' }}
              </span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-on-surface-variant">Alasan</span>
              <span class="font-semibold text-on-surface text-right">{{ form.reason }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-on-surface-variant">Petugas</span>
              <span class="font-semibold text-on-surface">{{ techState.activeTechnician.name }}</span>
            </div>
          </div>
        </div>

        <!-- Recent Transfer Log Card -->
        <div class="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-title-md font-title-md text-on-surface">Riwayat Mutasi Terbaru</h3>
            <span class="material-symbols-outlined text-[18px] text-on-surface-variant">history</span>
          </div>

          <div class="divide-y divide-outline-variant">
            <div
              v-for="mut in mutations.slice(0, 4)"
              :key="mut.id"
              class="py-3 first:pt-0 last:pb-0"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-label-md font-label-md text-on-surface truncate">
                  {{ mut.device_name }}
                </span>
                <span class="text-body-sm text-on-surface-variant shrink-0">
                  {{ formatRelativeTime(mut.created_at) }}
                </span>
              </div>
              <div class="text-body-sm text-on-surface-variant mt-0.5">
                {{ mut.from_room_name }} → {{ mut.to_room_name }} • {{ mut.reason }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Full Transfer Log History -->
    <section
      id="riwayat"
      class="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden"
    >
      <div
        class="px-5 py-4 border-b border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div>
          <h3 class="text-title-md font-title-md text-on-surface">Log Lengkap Mutasi Perangkat</h3>
          <p class="text-body-sm text-on-surface-variant">
            Total {{ filteredMutations.length }} catatan perpindahan tercatat.
          </p>
        </div>
        <div class="relative w-full sm:w-72">
          <span
            class="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
          >
            search
          </span>
          <input
            v-model="historySearch"
            type="text"
            placeholder="Cari barang, kamar, atau alasan..."
            class="w-full h-10 pl-9 pr-3 rounded-lg bg-surface-container-low border border-outline-variant text-body-sm focus:border-secondary focus:ring-2 focus:ring-secondary/20"
          />
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-surface-container-low/70 border-b border-outline-variant text-label-sm text-on-surface-variant uppercase">
              <th class="py-3 px-4">Barang</th>
              <th class="py-3 px-4">Rute Perpindahan</th>
              <th class="py-3 px-4">Alasan</th>
              <th class="py-3 px-4">Petugas</th>
              <th class="py-3 px-4 text-right">Waktu</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant/60">
            <tr
              v-for="mut in filteredMutations"
              :key="mut.id"
              class="hover:bg-surface-container-low/50 transition-colors"
            >
              <td class="py-3.5 px-4 text-label-lg text-on-surface">{{ mut.device_name }}</td>
              <td class="py-3.5 px-4">
                <span class="inline-flex items-center gap-1.5 font-mono-tabular text-body-sm">
                  <span>{{ mut.from_room_name }}</span>
                  <span class="material-symbols-outlined text-[14px] text-secondary">arrow_forward</span>
                  <span class="text-secondary font-semibold">{{ mut.to_room_name }}</span>
                </span>
              </td>
              <td class="py-3.5 px-4 text-body-sm text-on-surface-variant">
                {{ mut.reason }}
                <span v-if="mut.notes" class="block text-[11px] opacity-80">{{ mut.notes }}</span>
              </td>
              <td class="py-3.5 px-4 text-body-sm text-on-surface">{{ mut.technician }}</td>
              <td class="py-3.5 px-4 text-right text-body-sm text-on-surface-variant whitespace-nowrap">
                {{ formatRelativeTime(mut.created_at) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
