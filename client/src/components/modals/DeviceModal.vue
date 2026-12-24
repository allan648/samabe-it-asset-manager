<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { api } from '../../services/api';
import { requiresSerialNumber } from '../../utils/formatters';
import { useCategories } from '../../composables/useCategories';
import { useToast } from '../../composables/useToast';

const props = defineProps({
  open: Boolean,
  rooms: {
    type: Array,
    default: () => []
  },
  device: {
    type: Object,
    default: null
  },
  defaultRoomId: {
    type: String,
    default: ''
  },
  defaultCategory: {
    type: String,
    default: ''
  },
  defaultName: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['close', 'saved']);
const { categoryNames, loadCategories } = useCategories();
const { showToast } = useToast();

const saving = ref(false);

onMounted(() => {
  loadCategories();
});

const form = reactive({
  name: '',
  sn: '',
  category: 'Smart TV',
  room_id: '',
  condition: 'Normal',
  lynk_status: 'Synced',
  quantity: 1,
  notes: ''
});

const isEdit = computed(() => Boolean(props.device?.id));
const isSmartTv = computed(() => form.category.toLowerCase().includes('tv'));
const needsSn = computed(() => requiresSerialNumber(form.category));

watch(
  () => form.category,
  (cat) => {
    if (!requiresSerialNumber(cat)) {
      form.sn = '';
    }
  }
);

watch(
  () => [props.open, props.device, props.defaultRoomId, props.defaultCategory, props.defaultName],
  ([isOpen]) => {
    if (!isOpen) return;
    if (props.device) {
      form.name = props.device.name || '';
      form.sn = props.device.sn || '';
      form.category = props.device.category || 'Smart TV';
      form.room_id = props.device.room_id || '';
      form.condition = props.device.condition || 'Normal';
      form.lynk_status = props.device.lynk_status || 'Synced';
      form.quantity = 1;
      form.notes = props.device.notes || '';
    } else {
      form.name = props.defaultName || '';
      form.sn = '';
      form.category = props.defaultCategory || categoryNames.value[0] || 'Smart TV';
      form.room_id = props.defaultRoomId || props.rooms[0]?.id || '';
      form.condition = 'Normal';
      form.lynk_status = 'Synced';
      form.quantity = 1;
      form.notes = '';
    }
  },
  { immediate: true }
);

async function handleSubmit() {
  saving.value = true;
  try {
    const payload = {
      name: form.name,
      sn: needsSn.value ? form.sn : '',
      category: form.category,
      room_id: form.room_id,
      condition: form.condition,
      lynk_capable: isSmartTv.value,
      lynk_status: isSmartTv.value ? form.lynk_status : 'None',
      quantity: isEdit.value ? 1 : Number(form.quantity) || 1,
      notes: form.notes
    };

    const res = isEdit.value
      ? await api.updateDevice(props.device.id, payload)
      : await api.createDevice(payload);

    const addedCount = res.count || 1;
    showToast(
      isEdit.value
        ? `Perangkat ${res.device.name} berhasil diperbarui.`
        : addedCount > 1
          ? `${addedCount} unit ${res.device.name} berhasil ditambahkan.`
          : `Perangkat ${res.device.name} berhasil ditambahkan.`,
      'success'
    );
    emit('saved', res.device);
    emit('close');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary-container/50 backdrop-blur-sm"
    @click.self="$emit('close')"
  >
    <div
      class="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
    >
      <div class="px-5 py-4 border-b border-outline-variant flex items-center justify-between shrink-0">
        <div>
          <h3 class="text-headline-sm font-headline-sm text-on-surface">
            {{ isEdit ? 'Edit Perangkat IT' : 'Tambah Perangkat / Stok Baru' }}
          </h3>
          <p class="text-body-sm font-body-sm text-on-surface-variant">
            Catat unit baru atau tambah jumlah stok ke Kamar, Storage, maupun Area Outdoor.
          </p>
        </div>
        <button
          type="button"
          class="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
          @click="$emit('close')"
        >
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>

      <div v-if="rooms.length === 0" class="p-6 text-center space-y-3">
        <span class="material-symbols-outlined text-[36px] text-on-surface-variant">domain_add</span>
        <div>
          <p class="text-title-md text-on-surface">Belum ada Kamar, Storage, atau Area</p>
          <p class="text-body-sm text-on-surface-variant mt-1">
            Buat lokasi tempat barang terlebih dahulu di menu Room &amp; Area sebelum menambahkan perangkat.
          </p>
        </div>
        <div class="flex justify-center gap-2 pt-1">
          <button
            type="button"
            class="h-10 px-4 rounded-lg bg-surface-container-low text-label-md text-on-surface"
            @click="$emit('close')"
          >
            Tutup
          </button>
          <RouterLink
            to="/kamar"
            class="h-10 px-4 rounded-lg bg-secondary text-on-secondary text-label-md inline-flex items-center gap-1.5"
            @click="$emit('close')"
          >
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>Buka Room &amp; Area</span>
          </RouterLink>
        </div>
      </div>

      <form v-else class="p-5 space-y-4 overflow-y-auto" @submit.prevent="handleSubmit">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div :class="isEdit ? 'sm:col-span-3' : 'sm:col-span-2'">
            <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
              Nama Perangkat / Model
            </label>
            <input
              v-model="form.name"
              type="text"
              required
              placeholder='cth: Hikvision Bullet Outdoor 4MP'
              class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            />
          </div>

          <div v-if="!isEdit">
            <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
              Quantity (Qty)
            </label>
            <input
              v-model.number="form.quantity"
              type="number"
              min="1"
              max="50"
              required
              class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant font-mono-tabular text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
              Kategori
            </label>
            <select
              v-model="form.category"
              class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            >
              <option v-for="cat in categoryNames" :key="cat" :value="cat">
                {{ cat }}
              </option>
            </select>
          </div>

          <div v-if="needsSn">
            <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
              {{ !isEdit && form.quantity > 1 ? 'Prefix Serial Number / Kode Batch' : 'Serial Number' }}
            </label>
            <input
              v-model="form.sn"
              type="text"
              :required="needsSn"
              :placeholder="!isEdit && form.quantity > 1 ? 'cth: CCTV-OUT (jadi -01, -02)' : 'cth: HK-2026-001'"
              class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant font-mono text-body-md text-on-surface uppercase focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            />
          </div>

          <div
            v-else
            class="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/60 text-body-sm text-on-surface-variant"
          >
            <span class="material-symbols-outlined text-[18px] text-secondary shrink-0">info</span>
            <span>Kategori <strong>{{ form.category }}</strong> tidak memerlukan input Serial Number.</span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
              Tempat Barang (Room / Storage / Area)
            </label>
            <select
              v-model="form.room_id"
              required
              class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            >
              <option v-for="room in rooms" :key="room.id" :value="room.id">
                {{ room.name }} ({{ room.area }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
              Kondisi Perangkat
            </label>
            <select
              v-model="form.condition"
              class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            >
              <option value="Normal">Normal</option>
              <option value="Dalam Perbaikan">Dalam Perbaikan</option>
              <option value="Rusak">Rusak</option>
            </select>
          </div>
        </div>

        <div v-if="isSmartTv">
          <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
            Status Samsung LYNK Cloud
          </label>
          <div class="flex gap-2">
            <button
              type="button"
              class="flex-1 h-10 rounded-lg border text-label-md font-label-md transition-all"
              :class="
                form.lynk_status === 'Synced'
                  ? 'bg-secondary-container text-on-secondary-container border-secondary'
                  : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
              "
              @click="form.lynk_status = 'Synced'"
            >
              LYNK Cloud: Synced
            </button>
            <button
              type="button"
              class="flex-1 h-10 rounded-lg border text-label-md font-label-md transition-all"
              :class="
                form.lynk_status === 'Offline'
                  ? 'bg-error-container text-on-error-container border-error/40'
                  : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
              "
              @click="form.lynk_status = 'Offline'"
            >
              LYNK Cloud: Offline
            </button>
          </div>
        </div>

        <div>
          <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
            Catatan Teknis / Titik Pemasangan (Opsional)
          </label>
          <textarea
            v-model="form.notes"
            rows="2"
            placeholder="cth: Terpasang di tiang gerbang utara menghadap jalan masuk..."
            class="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
          ></textarea>
        </div>

        <div class="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            class="h-11 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-label-lg text-on-surface hover:bg-surface-container-low"
            @click="$emit('close')"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="saving"
            class="h-11 px-5 rounded-lg bg-secondary text-on-secondary text-label-lg font-label-lg hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-2"
          >
            <span class="material-symbols-outlined text-[18px]">save</span>
            <span>
              {{
                saving
                  ? 'Menyimpan...'
                  : isEdit
                    ? 'Simpan Perubahan'
                    : form.quantity > 1
                      ? `Simpan ${form.quantity} Unit`
                      : 'Simpan Perangkat'
              }}
            </span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
