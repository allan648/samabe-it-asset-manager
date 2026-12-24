<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../services/api';
import { useToast } from '../composables/useToast';
import { useDeviceHover } from '../composables/useDeviceHover';
import { VILLA_MAP_SIZE, VILLA_MAP_SPOTS, matchRoomForVilla } from '../data/villaMapSpots';
import StatusBadge from '../components/common/StatusBadge.vue';
import DeviceModal from '../components/modals/DeviceModal.vue';

const router = useRouter();
const { showToast } = useToast();
const { show: showDeviceHover, move: moveDeviceHover, hide: hideDeviceHover, hideNow: hideDeviceHoverNow } = useDeviceHover();

const loading = ref(true);
const rooms = ref([]);
const allDevices = ref([]);
const selectedVillaNumber = ref(null);
const filterMode = ref('all'); // 'all' | 'has_devices' | 'issues' | 'unregistered'
const searchQuery = ref('');
const isZoomed = ref(false);
const showDetailDrawer = ref(false);
const registeringVilla = ref(false);
const categoryFilter = ref('Semua');

// Device / Damage modals
const showDeviceModal = ref(false);
const editingDevice = ref(null);

async function loadData() {
  loading.value = true;
  try {
    const [roomRes, devRes] = await Promise.all([api.getRooms(), api.getDevices()]);
    rooms.value = roomRes.rooms || [];
    allDevices.value = devRes.devices || [];
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loading.value = false;
  }
}

function handleKeydown(e) {
  if (e.key === 'Escape' && showDetailDrawer.value && !showDeviceModal.value) {
    showDetailDrawer.value = false;
  }
}

onMounted(() => {
  loadData();
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});

const villaEntries = computed(() => {
  return VILLA_MAP_SPOTS.map((spot) => {
    const room = matchRoomForVilla(rooms.value, spot.number);
    const devices = room?.devices || [];
    const issueCount = devices.filter((d) => d.condition !== 'Normal').length;
    const damagedCount = devices.filter((d) => d.condition === 'Rusak').length;
    const repairCount = devices.filter((d) => d.condition === 'Dalam Perbaikan').length;

    return {
      ...spot,
      room,
      devices,
      deviceCount: devices.length,
      issueCount,
      damagedCount,
      repairCount,
      isRegistered: Boolean(room)
    };
  });
});

const summaryStats = computed(() => {
  const registered = villaEntries.value.filter((v) => v.isRegistered).length;
  const totalDevices = villaEntries.value.reduce((sum, v) => sum + v.deviceCount, 0);
  const totalIssues = villaEntries.value.reduce((sum, v) => sum + v.issueCount, 0);
  return {
    totalVillas: villaEntries.value.length,
    registered,
    totalDevices,
    totalIssues
  };
});

const filteredVillaEntries = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return villaEntries.value.filter((v) => {
    if (filterMode.value === 'has_devices' && v.deviceCount === 0) return false;
    if (filterMode.value === 'issues' && v.issueCount === 0) return false;
    if (filterMode.value === 'unregistered' && v.isRegistered) return false;
    if (q) {
      const matchNum = String(v.number).includes(q) || v.label.toLowerCase().includes(q);
      const matchRoom = (v.room?.name || '').toLowerCase().includes(q);
      const matchDev = v.devices.some(
        (d) => d.name.toLowerCase().includes(q) || (d.sn || '').toLowerCase().includes(q)
      );
      return matchNum || matchRoom || matchDev;
    }
    return true;
  });
});

const selectedVilla = computed(() => {
  if (selectedVillaNumber.value === null) return null;
  return villaEntries.value.find((v) => v.number === selectedVillaNumber.value) || null;
});

const selectedVillaCategories = computed(() => {
  const list = selectedVilla.value?.devices || [];
  const map = new Map();
  for (const dev of list) {
    map.set(dev.category, (map.get(dev.category) || 0) + 1);
  }
  return Array.from(map.entries()).map(([category, count]) => ({ category, count }));
});

const filteredSelectedDevices = computed(() => {
  const list = selectedVilla.value?.devices || [];
  if (categoryFilter.value === 'Semua') return list;
  return list.filter((d) => d.category === categoryFilter.value);
});

function selectVilla(villaNumber) {
  selectedVillaNumber.value = villaNumber;
  categoryFilter.value = 'Semua';
  showDetailDrawer.value = true;
}

function isSpotHighlighted(entry) {
  return filteredVillaEntries.value.some((v) => v.number === entry.number);
}

function spotRingClass(entry) {
  const isSelected = selectedVillaNumber.value === entry.number && showDetailDrawer.value;
  if (isSelected) {
    return 'ring-4 ring-white border-2 border-secondary bg-secondary/40 scale-125 z-30 shadow-xl';
  }
  if (entry.damagedCount > 0) {
    return 'ring-2 ring-error bg-error/25 border border-white/90 hover:scale-125 z-20';
  }
  if (entry.repairCount > 0) {
    return 'ring-2 ring-amber-400 bg-amber-400/25 border border-white/90 hover:scale-125 z-20';
  }
  if (entry.deviceCount > 0) {
    return 'ring-2 ring-white bg-secondary/20 border border-secondary hover:scale-125 z-10';
  }
  return 'border border-white/60 bg-transparent hover:bg-secondary/35 hover:ring-2 hover:ring-white hover:scale-125';
}

async function registerVillaRoom() {
  if (!selectedVilla.value || selectedVilla.value.isRegistered) return;
  registeringVilla.value = true;
  try {
    const v = selectedVilla.value;
    const res = await api.createRoom({
      name: v.label,
      type: v.defaultType,
      area: 'Villas',
      floor: v.number === 42 ? 'Royal Samabe Residence' : 'Area Villa',
      status: 'Vacant'
    });
    showToast(`${res.room.name} berhasil didaftarkan ke database.`, 'success');
    await loadData();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    registeringVilla.value = false;
  }
}

function openAddDeviceToVilla() {
  if (!selectedVilla.value?.room) return;
  editingDevice.value = null;
  showDeviceModal.value = true;
}

function openEditDevice(dev) {
  editingDevice.value = dev;
  showDeviceModal.value = true;
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <!-- Page Header -->
    <section class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <div class="text-label-sm font-label-sm text-secondary tracking-wider mb-1">
          PETA INTERAKTIF RESORT
        </div>
        <h2 class="text-headline-lg font-headline-lg text-on-surface">Peta Villa &amp; Aset IT</h2>
        <p class="text-body-md font-body-md text-on-surface-variant mt-1">
          Klik nomor villa (bulatan hijau) pada peta untuk melihat seluruh barang IT yang terpasang di villa tersebut.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="h-10 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-label-md text-on-surface inline-flex items-center gap-1.5"
          @click="isZoomed = !isZoomed"
        >
          <span class="material-symbols-outlined text-[18px] text-secondary">
            {{ isZoomed ? 'zoom_out' : 'zoom_in' }}
          </span>
          <span>{{ isZoomed ? 'Ukuran Normal' : 'Perbesar Peta' }}</span>
        </button>

        <RouterLink
          to="/kamar"
          class="h-10 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-label-md text-on-surface inline-flex items-center gap-1.5"
        >
          <span class="material-symbols-outlined text-[18px] text-secondary">grid_view</span>
          <span>Daftar Room (3×3)</span>
        </RouterLink>
      </div>
    </section>

    <!-- Summary KPI Strip -->
    <section aria-label="Ringkasan Villa" class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm">
        <div class="text-label-md text-on-surface-variant">Total Villa di Peta</div>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-on-surface tabular-nums">
            {{ summaryStats.totalVillas }}
          </span>
          <span class="material-symbols-outlined text-secondary text-[22px]">villa</span>
        </div>
      </div>

      <div class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm">
        <div class="text-label-md text-on-surface-variant">Villa Terdaftar (DB)</div>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-secondary tabular-nums">
            {{ loading ? '—' : summaryStats.registered }}
          </span>
          <span class="text-label-sm bg-secondary-container/50 text-on-secondary-fixed-variant px-2 py-0.5 rounded-full">
            Siap Kelola
          </span>
        </div>
      </div>

      <div class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm">
        <div class="text-label-md text-on-surface-variant">Total Barang IT Villa</div>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-on-surface tabular-nums">
            {{ loading ? '—' : summaryStats.totalDevices }}
          </span>
          <span class="material-symbols-outlined text-secondary text-[22px]">devices</span>
        </div>
      </div>

      <div class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm">
        <div class="text-label-md text-on-surface-variant">Perbaikan / Rusak</div>
        <div class="mt-1.5 flex items-baseline justify-between">
          <span
            class="text-headline-lg font-headline-lg tabular-nums"
            :class="summaryStats.totalIssues > 0 ? 'text-error' : 'text-on-surface'"
          >
            {{ loading ? '—' : summaryStats.totalIssues }}
          </span>
          <span class="material-symbols-outlined text-error text-[22px]">report_problem</span>
        </div>
      </div>
    </section>

    <!-- Search, Filter & Legend Bar -->
    <section
      class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-3.5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3"
    >
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
        <div class="relative flex-1 max-w-xs">
          <span
            class="material-symbols-outlined text-[19px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          >
            search
          </span>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari no. villa, barang, atau SN..."
            class="w-full h-10 pl-9 pr-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-sm focus:border-secondary focus:ring-2 focus:ring-secondary/20"
          />
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="tab in [
              { key: 'all', label: 'Semua (33)' },
              { key: 'has_devices', label: 'Ada Barang IT' },
              { key: 'issues', label: 'Bermasalah' },
              { key: 'unregistered', label: 'Belum Terdaftar' }
            ]"
            :key="tab.key"
            type="button"
            class="px-3 py-1.5 rounded-full text-label-sm font-label-sm transition-all"
            :class="
              filterMode === tab.key
                ? 'bg-secondary text-on-secondary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high'
            "
            @click="filterMode = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Legend -->
      <div class="flex flex-wrap items-center gap-3 text-[11px] font-medium text-on-surface-variant">
        <span class="inline-flex items-center gap-1.5">
          <span class="w-3 h-3 rounded-full border-2 border-emerald-500 bg-emerald-500/20"></span>
          <span>Normal / Klik</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-3 h-3 rounded-full border-2 border-secondary bg-secondary text-[8px] text-white flex items-center justify-center font-bold">
            2
          </span>
          <span>Jml Barang</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-3 h-3 rounded-full border-2 border-amber-400 bg-amber-400/30"></span>
          <span>Perbaikan</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-3 h-3 rounded-full border-2 border-error bg-error/30"></span>
          <span>Rusak</span>
        </span>
      </div>
    </section>

    <!-- Interactive Villa Map Container -->
    <section
      class="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-sm overflow-hidden"
    >
      <div class="px-4 py-3 border-b border-outline-variant/60 flex items-center justify-between gap-2 bg-surface-container-low/40">
        <div class="flex items-center gap-2 text-label-md text-on-surface">
          <span class="material-symbols-outlined text-[18px] text-secondary">touch_app</span>
          <span>Klik langsung bulatan hijau bernomor villa pada peta di bawah</span>
        </div>
        <span class="text-body-sm text-on-surface-variant hidden sm:inline">
          Samabe Bali Suites &amp; Villas — Area Villas
        </span>
      </div>

      <div class="overflow-x-auto bg-primary-container/5 p-2 sm:p-3">
        <div
          class="relative mx-auto rounded-xl overflow-hidden shadow-md border border-outline-variant/60 select-none transition-all duration-300"
          :class="isZoomed ? 'min-w-[1250px] w-[1250px]' : 'w-full min-w-[680px] max-w-[1160px]'"
          :style="{ aspectRatio: `${VILLA_MAP_SIZE.width} / ${VILLA_MAP_SIZE.height}` }"
        >
          <!-- Map Image -->
          <img
            src="/maps/villa-map.jpg"
            alt="Peta Lokasi Villa Samabe Bali Suites & Villas"
            class="w-full h-full object-cover block"
            draggable="false"
          />

          <!-- Clickable Green Circle Hotspots -->
          <button
            v-for="entry in villaEntries"
            :key="entry.number"
            type="button"
            :aria-label="`${entry.label}: ${entry.isRegistered ? `${entry.deviceCount} barang IT` : 'belum terdaftar'}`"
            class="group absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-150 focus:outline-none focus:ring-4 focus:ring-secondary-fixed cursor-pointer"
            :class="[
              spotRingClass(entry),
              isSpotHighlighted(entry) ? 'opacity-100' : 'opacity-25 pointer-events-none'
            ]"
            :style="{
              left: `${entry.x}%`,
              top: `${entry.y}%`,
              width: '3.1%',
              aspectRatio: '1 / 1',
              minWidth: '24px'
            }"
            @click="selectVilla(entry.number)"
          >
            <span class="sr-only">{{ entry.label }}</span>

            <!-- Device Count / Status Corner Pill -->
            <span
              v-if="entry.deviceCount > 0"
              class="absolute -top-2 -right-2 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center shadow-md ring-1 ring-white"
              :class="
                entry.damagedCount > 0
                  ? 'bg-error text-white'
                  : entry.repairCount > 0
                    ? 'bg-amber-500 text-white'
                    : 'bg-secondary text-white'
              "
            >
              {{ entry.deviceCount }}
            </span>

            <!-- Hover Tooltip -->
            <span
              class="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-2.5 py-1 rounded-lg bg-primary-container text-on-primary text-[11px] font-semibold whitespace-nowrap shadow-lg z-40"
            >
              {{ entry.label }}
              <span class="font-normal text-secondary-fixed">
                •
                {{
                  !entry.isRegistered
                    ? 'Belum terdaftar'
                    : entry.deviceCount === 0
                      ? '0 barang'
                      : `${entry.deviceCount} barang${entry.issueCount > 0 ? ` (${entry.issueCount} mslh)` : ''}`
                }}
              </span>
            </span>
          </button>
        </div>
      </div>
    </section>

    <!-- Quick Villa Selector Grid (easy tap / fallback on mobile) -->
    <section
      class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm space-y-3"
    >
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-title-md font-title-md text-on-surface flex items-center gap-2">
          <span class="material-symbols-outlined text-[19px] text-secondary">apps</span>
          <span>Pilih Cepat Nomor Villa</span>
        </h3>
        <span class="text-body-sm text-on-surface-variant">
          {{ filteredVillaEntries.length }} villa ditampilkan
        </span>
      </div>

      <div class="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-11 gap-2">
        <button
          v-for="entry in filteredVillaEntries"
          :key="entry.number"
          type="button"
          class="relative px-2 py-2.5 rounded-xl border text-center transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5"
          :class="
            selectedVillaNumber === entry.number && showDetailDrawer
              ? 'bg-secondary text-on-secondary border-secondary shadow-sm'
              : entry.damagedCount > 0
                ? 'bg-error-container/50 text-on-error-container border-error/40 hover:bg-error-container'
                : entry.repairCount > 0
                  ? 'bg-tertiary-fixed/60 text-on-tertiary-fixed-variant border-amber-400/50 hover:bg-tertiary-fixed'
                  : entry.deviceCount > 0
                    ? 'bg-secondary-container/40 text-on-secondary-fixed-variant border-secondary/30 hover:bg-secondary-container/70'
                    : 'bg-surface-container-low/60 text-on-surface border-outline-variant/70 hover:border-secondary/50'
          "
          @click="selectVilla(entry.number)"
        >
          <span class="font-mono-tabular text-label-lg font-bold leading-none">{{ entry.number }}</span>
          <span class="text-[10px] leading-tight opacity-85">
            {{ entry.deviceCount > 0 ? `${entry.deviceCount} IT` : entry.isRegistered ? '0 IT' : '—' }}
          </span>
        </button>
      </div>
    </section>

    <!-- Slide-Over Detail Drawer / Bottom Sheet When Villa Is Clicked -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="showDetailDrawer && selectedVilla"
        class="fixed inset-0 z-50 bg-primary-container/45 backdrop-blur-[2px] flex justify-end items-end lg:items-stretch"
        @click.self="showDetailDrawer = false"
      >
        <div
          class="w-full lg:max-w-lg max-h-[88vh] lg:max-h-full lg:h-full bg-surface-container-lowest rounded-t-2xl lg:rounded-none shadow-2xl border-t lg:border-t-0 lg:border-l border-outline-variant flex flex-col overflow-hidden"
        >
          <!-- Drawer Header -->
          <div class="px-5 py-4 border-b border-outline-variant flex items-start justify-between gap-3 shrink-0">
            <div class="flex items-start gap-3 min-w-0">
              <div
                class="w-11 h-11 rounded-xl bg-emerald-600 text-white font-mono-tabular font-bold text-headline-sm flex items-center justify-center shrink-0 shadow-sm"
              >
                {{ selectedVilla.number }}
              </div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-headline-sm font-headline-sm text-on-surface truncate">
                    {{ selectedVilla.room?.name || selectedVilla.label }}
                  </h3>
                  <StatusBadge v-if="selectedVilla.room" :status="selectedVilla.room.status" />
                  <span
                    v-else
                    class="inline-flex items-center h-6 px-2.5 rounded-full bg-surface-container text-on-surface-variant text-label-sm"
                  >
                    Belum Terdaftar
                  </span>
                </div>
                <p class="text-body-sm text-on-surface-variant mt-0.5 truncate">
                  {{ selectedVilla.room?.type || selectedVilla.defaultType }}
                  • {{ selectedVilla.room?.area || 'Villas' }}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Tutup panel villa"
              class="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low shrink-0"
              @click="showDetailDrawer = false"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <!-- Drawer Body -->
          <div class="flex-1 overflow-y-auto p-5 space-y-4">
            <!-- If villa is NOT registered yet in DB -->
            <div
              v-if="!selectedVilla.isRegistered"
              class="p-6 rounded-xl bg-surface-container-low border border-outline-variant text-center space-y-3"
            >
              <span class="material-symbols-outlined text-[40px] text-secondary">add_home</span>
              <div>
                <h4 class="text-title-md font-title-md text-on-surface">
                  {{ selectedVilla.label }} belum ada di database
                </h4>
                <p class="text-body-sm text-on-surface-variant mt-1">
                  Daftarkan {{ selectedVilla.label }} sekarang agar Anda dapat langsung menambahkan dan melacak seluruh perangkat IT di villa ini.
                </p>
              </div>
              <button
                type="button"
                :disabled="registeringVilla"
                class="h-11 px-5 rounded-lg bg-secondary text-on-secondary text-label-lg font-label-lg inline-flex items-center gap-2 hover:opacity-95 disabled:opacity-60"
                @click="registerVillaRoom"
              >
                <span class="material-symbols-outlined text-[20px]">add</span>
                <span>{{ registeringVilla ? 'Mendaftarkan...' : `Daftarkan ${selectedVilla.label}` }}</span>
              </button>
            </div>

            <!-- If villa IS registered -->
            <template v-else>
              <!-- Mini Stats -->
              <div class="grid grid-cols-3 gap-2.5 text-center">
                <div class="p-3 rounded-xl bg-surface-container-low border border-outline-variant/60">
                  <div class="text-[11px] text-on-surface-variant">Total Barang</div>
                  <div class="text-headline-sm font-bold text-on-surface tabular-nums">
                    {{ selectedVilla.deviceCount }}
                  </div>
                </div>
                <div class="p-3 rounded-xl bg-secondary-container/35 border border-secondary/20">
                  <div class="text-[11px] text-on-secondary-fixed-variant">Normal</div>
                  <div class="text-headline-sm font-bold text-secondary tabular-nums">
                    {{ selectedVilla.deviceCount - selectedVilla.issueCount }}
                  </div>
                </div>
                <div
                  class="p-3 rounded-xl border"
                  :class="
                    selectedVilla.issueCount > 0
                      ? 'bg-error-container/50 border-error/30 text-on-error-container'
                      : 'bg-surface-container-low border-outline-variant/60 text-on-surface-variant'
                  "
                >
                  <div class="text-[11px]">Bermasalah</div>
                  <div class="text-headline-sm font-bold tabular-nums">
                    {{ selectedVilla.issueCount }}
                  </div>
                </div>
              </div>

              <!-- Category Filter Pills inside Drawer -->
              <div v-if="selectedVilla.devices.length > 0" class="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  class="px-3 py-1 rounded-full text-label-sm transition-all"
                  :class="
                    categoryFilter === 'Semua'
                      ? 'bg-secondary text-on-secondary'
                      : 'bg-surface-container-low text-on-surface-variant'
                  "
                  @click="categoryFilter = 'Semua'"
                >
                  Semua ({{ selectedVilla.devices.length }})
                </button>
                <button
                  v-for="cat in selectedVillaCategories"
                  :key="cat.category"
                  type="button"
                  class="px-3 py-1 rounded-full text-label-sm transition-all"
                  :class="
                    categoryFilter === cat.category
                      ? 'bg-secondary text-on-secondary'
                      : 'bg-surface-container-low text-on-surface-variant'
                  "
                  @click="categoryFilter = cat.category"
                >
                  {{ cat.category }} ({{ cat.count }})
                </button>
              </div>

              <!-- Empty Devices State -->
              <div
                v-if="selectedVilla.devices.length === 0"
                class="p-8 rounded-xl border border-dashed border-outline-variant text-center space-y-2"
              >
                <span class="material-symbols-outlined text-[36px] text-on-surface-variant">
                  devices_other
                </span>
                <p class="text-title-md text-on-surface">
                  Belum ada barang IT di {{ selectedVilla.room.name }}
                </p>
                <p class="text-body-sm text-on-surface-variant">
                  Tambahkan Smart TV, Wi-Fi AP, Telepon, Smart Door, atau perangkat lainnya.
                </p>
              </div>

              <!-- IT Devices List Cards -->
              <div v-else class="space-y-2.5">
                <article
                  v-for="dev in filteredSelectedDevices"
                  :key="dev.id"
                  class="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 hover:border-secondary/50 hover:bg-secondary-container/10 space-y-2.5 transition-colors cursor-default"
                  @mouseenter="showDeviceHover(dev, selectedVilla.room, $event)"
                  @mousemove="moveDeviceHover($event)"
                  @mouseleave="hideDeviceHover()"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="flex items-start gap-2.5 min-w-0">
                      <div
                        class="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary shrink-0"
                      >
                        <span class="material-symbols-outlined text-[20px]">{{ dev.icon }}</span>
                      </div>
                      <div class="min-w-0">
                        <h4 class="text-label-lg font-label-lg text-on-surface truncate">{{ dev.name }}</h4>
                        <p class="text-body-sm text-on-surface-variant">{{ dev.category }}</p>
                      </div>
                    </div>
                    <StatusBadge :status="dev.condition" dot />
                  </div>

                  <div class="flex flex-wrap items-center justify-between gap-2 text-body-sm">
                    <span
                      class="font-mono-tabular text-[12px] px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant/60 text-on-surface"
                    >
                      {{ dev.sn ? `SN: ${dev.sn}` : 'Tanpa SN' }}
                    </span>

                    <span
                      v-if="dev.lynk_capable"
                      class="inline-flex items-center gap-1 text-label-sm"
                      :class="dev.lynk_status === 'Synced' ? 'text-secondary' : 'text-error'"
                    >
                      <span class="material-symbols-outlined text-[14px]">
                        {{ dev.lynk_status === 'Synced' ? 'cloud_done' : 'cloud_off' }}
                      </span>
                      <span>LYNK: {{ dev.lynk_status }}</span>
                    </span>
                  </div>

                  <p v-if="dev.notes" class="text-body-sm text-on-surface-variant bg-surface-container-low/50 px-2.5 py-1.5 rounded-lg">
                    {{ dev.notes }}
                  </p>

                  <div class="pt-2 border-t border-outline-variant/50 flex items-center justify-end gap-1.5" @mouseenter="hideDeviceHoverNow()">
                    <button
                      type="button"
                      class="px-2.5 py-1 rounded-lg border border-outline-variant bg-surface-container-lowest text-label-sm text-on-surface hover:bg-surface-container-low"
                      @click="router.push({ path: '/mutasi', query: { deviceId: String(dev.id) } })"
                    >
                      Mutasi
                    </button>
                    <button
                      type="button"
                      class="px-2.5 py-1 rounded-lg border border-outline-variant bg-surface-container-lowest text-label-sm text-on-surface hover:bg-surface-container-low"
                      @click="openEditDevice(dev)"
                    >
                      Edit
                    </button>
                  </div>
                </article>
              </div>
            </template>
          </div>

          <!-- Drawer Footer Actions -->
          <div
            v-if="selectedVilla.isRegistered"
            class="px-5 py-4 border-t border-outline-variant bg-surface-container-low/40 flex flex-wrap items-center gap-2.5 shrink-0"
          >
            <button
              type="button"
              class="flex-1 h-11 px-4 rounded-lg bg-secondary text-on-secondary text-label-lg font-label-lg inline-flex items-center justify-center gap-2 hover:opacity-95"
              @click="openAddDeviceToVilla"
            >
              <span class="material-symbols-outlined text-[19px]">add</span>
              <span>Tambah Barang ke {{ selectedVilla.room.name }}</span>
            </button>

            <RouterLink
              :to="{ path: '/kamar', query: { room: selectedVilla.room.id } }"
              class="h-11 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-label-md text-on-surface inline-flex items-center justify-center hover:bg-surface-container-low"
              title="Buka di halaman Room & Area"
            >
              <span class="material-symbols-outlined text-[19px]">open_in_new</span>
            </RouterLink>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Modals -->
    <DeviceModal
      :open="showDeviceModal"
      :rooms="rooms"
      :device="editingDevice"
      :default-room-id="selectedVilla?.room?.id || ''"
      @close="showDeviceModal = false"
      @saved="loadData"
    />
  </div>
</template>
