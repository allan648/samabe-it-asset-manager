<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import { RESORT_AREAS } from '../utils/formatters';
import { useToast } from '../composables/useToast';
import { useDeviceHover } from '../composables/useDeviceHover';
import StatusBadge from '../components/common/StatusBadge.vue';
import DeviceModal from '../components/modals/DeviceModal.vue';

const route = useRoute();
const router = useRouter();
const { showToast } = useToast();
const { show: showDeviceHover, move: moveDeviceHover, hide: hideDeviceHover, hideNow: hideDeviceHoverNow } = useDeviceHover();

const PAGE_SIZE = 9; // Grid 3 x 3

const loading = ref(true);
const rooms = ref([]);
const allDevices = ref([]);
const selectedRoomId = ref(String(route.query.room || ''));
const placeTab = ref('all'); // 'all' | 'rooms' | 'storage' | 'outdoor'
const selectedArea = ref(String(route.query.area || 'Semua Area'));
const searchQuery = ref('');
const detailCategoryFilter = ref('Semua');
const currentPage = ref(1);
const showAllCards = ref(false);
const detailSectionRef = ref(null);

// Location Modal
const showLocationModal = ref(false);
const editingRoomId = ref(null);
const savingLocation = ref(false);
const locationForm = reactive({
  kind: 'Kamar / Suite',
  name: '',
  type: 'Ocean Front Suite',
  area: 'Suites Building 1',
  floor: 'Lantai 1',
  status: 'Vacant'
});

// Device / Damage Modals
const showDeviceModal = ref(false);
const editingDevice = ref(null);

const locationKinds = [
  { key: 'Kamar / Suite', label: 'Kamar / Suite', icon: 'meeting_room', desc: 'Suites Building 1 & 2' },
  { key: 'Villa', label: 'Villa', icon: 'villa', desc: 'Unit Villa Resort' },
  { key: 'Storage / Gudang', label: 'Storage / Gudang', icon: 'inventory_2', desc: 'Tempat Stok & Bengkel' },
  { key: 'Area (Outdoor / CCTV)', label: 'Area (Outdoor)', icon: 'videocam', desc: 'Pemasangan CCTV Outdoor' }
];

async function loadData() {
  loading.value = true;
  try {
    const [roomRes, devRes] = await Promise.all([api.getRooms(), api.getDevices()]);
    rooms.value = roomRes.rooms || [];
    allDevices.value = devRes.devices || [];

    if (!selectedRoomId.value || !rooms.value.some((r) => r.id === selectedRoomId.value)) {
      selectedRoomId.value = rooms.value[0]?.id || '';
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);

watch(
  () => route.query,
  (q) => {
    if (q.room) selectedRoomId.value = String(q.room);
    if (q.area) {
      selectedArea.value = String(q.area);
      if (q.area === 'Storage / Gudang') placeTab.value = 'storage';
      else if (q.area === 'Area (Outdoor / CCTV)') placeTab.value = 'outdoor';
    }
  }
);

function roomMatchesPlaceTab(room, tab) {
  if (tab === 'rooms') {
    return ['Suites Building 1', 'Suites Building 2', 'Villas'].includes(room.area);
  }
  if (tab === 'storage') {
    return room.area === 'Storage / Gudang';
  }
  if (tab === 'outdoor') {
    return room.area === 'Area (Outdoor / CCTV)';
  }
  return true;
}

const tabSummaries = computed(() => {
  const calc = (tab) => {
    const list = rooms.value.filter((r) => roomMatchesPlaceTab(r, tab));
    const items = list.reduce((sum, r) => sum + (Number(r.device_count) || 0), 0);
    return { places: list.length, items };
  };
  return {
    all: calc('all'),
    rooms: calc('rooms'),
    storage: calc('storage'),
    outdoor: calc('outdoor')
  };
});

const filteredRooms = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return rooms.value.filter((r) => {
    if (!roomMatchesPlaceTab(r, placeTab.value)) return false;
    const matchesArea =
      placeTab.value !== 'all' && placeTab.value !== 'rooms'
        ? true
        : selectedArea.value === 'Semua Area' || r.area === selectedArea.value;
    const matchesSearch =
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.type.toLowerCase().includes(q) ||
      r.area.toLowerCase().includes(q) ||
      r.floor.toLowerCase().includes(q);
    return matchesArea && matchesSearch;
  });
});

watch([placeTab, selectedArea, searchQuery], () => {
  currentPage.value = 1;
});

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRooms.value.length / PAGE_SIZE)));

watch(totalPages, (tp) => {
  if (currentPage.value > tp) currentPage.value = tp;
});

const displayedRooms = computed(() => {
  if (showAllCards.value) return filteredRooms.value;
  const start = (currentPage.value - 1) * PAGE_SIZE;
  return filteredRooms.value.slice(start, start + PAGE_SIZE);
});

watch(filteredRooms, (list) => {
  if (list.length > 0 && !list.some((r) => r.id === selectedRoomId.value)) {
    selectedRoomId.value = list[0].id;
  }
});

const selectedRoom = computed(() => {
  return filteredRooms.value.find((r) => r.id === selectedRoomId.value) || filteredRooms.value[0] || null;
});

watch(selectedRoom, () => {
  detailCategoryFilter.value = 'Semua';
});

const selectedRoomCategoryCounts = computed(() => {
  const list = selectedRoom.value?.devices || [];
  const map = new Map();
  for (const dev of list) {
    map.set(dev.category, (map.get(dev.category) || 0) + 1);
  }
  return Array.from(map.entries()).map(([category, count]) => ({ category, count }));
});

const filteredRoomDevices = computed(() => {
  const list = selectedRoom.value?.devices || [];
  if (detailCategoryFilter.value === 'Semua') return list;
  return list.filter((d) => d.category === detailCategoryFilter.value);
});

async function selectRoomAndScroll(roomId) {
  selectedRoomId.value = roomId;
  await nextTick();
  detailSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function iconForPlace(room) {
  if (room.area === 'Area (Outdoor / CCTV)' || room.status === 'Outdoor') return 'videocam';
  if (room.area === 'Storage / Gudang' || room.status === 'Storage') return 'inventory_2';
  if (room.area === 'Villas') return 'villa';
  return 'meeting_room';
}

function categoryPreviewForPlace(room) {
  const counts = {};
  for (const d of room.devices || []) {
    counts[d.category] = (counts[d.category] || 0) + 1;
  }
  return Object.entries(counts)
    .slice(0, 3)
    .map(([cat, qty]) => `${cat}: ${qty}`);
}

function setPlaceTab(tab) {
  placeTab.value = tab;
  if (tab === 'all' || tab === 'rooms') {
    selectedArea.value = 'Semua Area';
  }
}

function setLocationKind(kind) {
  locationForm.kind = kind;
  if (kind === 'Storage / Gudang') {
    locationForm.area = 'Storage / Gudang';
    locationForm.status = 'Storage';
    if (!editingRoomId.value) {
      locationForm.type = 'Tempat Stok Barang';
      locationForm.floor = 'Back of House';
    }
  } else if (kind === 'Area (Outdoor / CCTV)') {
    locationForm.area = 'Area (Outdoor / CCTV)';
    locationForm.status = 'Outdoor';
    if (!editingRoomId.value) {
      locationForm.type = 'Area Pemasangan CCTV Outdoor';
      locationForm.floor = 'Zona Outdoor';
    }
  } else if (kind === 'Villa') {
    locationForm.area = 'Villas';
    if (['Storage', 'Outdoor'].includes(locationForm.status)) locationForm.status = 'Vacant';
    if (!editingRoomId.value) {
      locationForm.type = 'One Bedroom Villa';
      locationForm.floor = 'Area Villa';
    }
  } else {
    if (!['Suites Building 1', 'Suites Building 2'].includes(locationForm.area)) {
      locationForm.area = 'Suites Building 1';
    }
    if (['Storage', 'Outdoor'].includes(locationForm.status)) locationForm.status = 'Vacant';
    if (!editingRoomId.value) {
      locationForm.type = 'Ocean Front Suite';
      locationForm.floor = 'Lantai 1';
    }
  }
}

function openCreateLocation(presetKind = null) {
  editingRoomId.value = null;
  locationForm.name = '';
  const defaultKind =
    presetKind ||
    (placeTab.value === 'storage'
      ? 'Storage / Gudang'
      : placeTab.value === 'outdoor'
        ? 'Area (Outdoor / CCTV)'
        : 'Kamar / Suite');
  setLocationKind(defaultKind);
  showLocationModal.value = true;
}

function openEditLocation(room) {
  editingRoomId.value = room.id;
  locationForm.name = room.name;
  locationForm.type = room.type;
  locationForm.area = room.area;
  locationForm.floor = room.floor;
  locationForm.status = room.status;
  locationForm.kind =
    room.area === 'Area (Outdoor / CCTV)'
      ? 'Area (Outdoor / CCTV)'
      : room.area === 'Storage / Gudang'
        ? 'Storage / Gudang'
        : room.area === 'Villas'
          ? 'Villa'
          : 'Kamar / Suite';
  showLocationModal.value = true;
}

async function saveLocation() {
  savingLocation.value = true;
  try {
    const payload = {
      name: locationForm.name,
      type: locationForm.type,
      area: locationForm.area,
      floor: locationForm.floor,
      status: locationForm.status
    };

    if (editingRoomId.value) {
      const res = await api.updateRoom(editingRoomId.value, payload);
      selectedRoomId.value = res.room.id;
      showToast(`Lokasi ${res.room.name} berhasil diperbarui.`, 'success');
    } else {
      const res = await api.createRoom(payload);
      selectedRoomId.value = res.room.id;
      showToast(`Lokasi ${res.room.name} berhasil ditambahkan.`, 'success');
    }
    showLocationModal.value = false;
    await loadData();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    savingLocation.value = false;
  }
}

async function deleteLocation(room) {
  try {
    await api.deleteRoom(room.id);
    showToast(`Lokasi ${room.name} berhasil dihapus.`, 'success');
    await loadData();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openAddDeviceToPlace() {
  editingDevice.value = null;
  showDeviceModal.value = true;
}

function openEditDevice(dev) {
  editingDevice.value = dev;
  showDeviceModal.value = true;
}

function goMutateFirstDevice() {
  const first = selectedRoom.value?.devices?.[0];
  if (first) {
    router.push({ path: '/mutasi', query: { deviceId: String(first.id) } });
  } else {
    router.push('/mutasi');
  }
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <!-- Page Header -->
    <section class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h2 class="text-headline-lg font-headline-lg text-on-surface">Room, Storage &amp; Area</h2>
        <p class="text-body-md font-body-md text-on-surface-variant mt-1">
          Kelola tempat penyimpanan gudang, kamar tamu (grid 3×3), serta area outdoor pemasangan CCTV.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <RouterLink
          to="/villa"
          class="h-11 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface text-label-md lg:text-label-lg font-label-lg inline-flex items-center justify-center gap-2 hover:bg-surface-container-low transition-all shrink-0"
        >
          <span class="material-symbols-outlined text-[20px] text-secondary">map</span>
          <span>Buka Peta Villa</span>
        </RouterLink>

        <button
          type="button"
          class="h-11 px-4 rounded-lg bg-secondary text-on-secondary text-label-md lg:text-label-lg font-label-lg inline-flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all shadow-sm shrink-0"
          @click="openCreateLocation()"
        >
          <span class="material-symbols-outlined text-[20px]">add_location_alt</span>
          <span>Tambah Tempat / Area</span>
        </button>
      </div>
    </section>

    <!-- 4 Place-Type Summary Tabs -->
    <section aria-label="Kategori Tempat Barang" class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <button
        type="button"
        class="text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3"
        :class="
          placeTab === 'all'
            ? 'bg-secondary text-on-secondary border-secondary shadow-sm'
            : 'bg-surface-container-lowest border-outline-variant/80 hover:border-secondary/40 text-on-surface'
        "
        @click="setPlaceTab('all')"
      >
        <div>
          <div
            class="text-label-md font-label-md"
            :class="placeTab === 'all' ? 'text-secondary-fixed' : 'text-on-surface-variant'"
          >
            Semua Tempat
          </div>
          <div class="text-headline-sm font-headline-sm mt-1 tabular-nums">
            {{ tabSummaries.all.places }} Lokasi
          </div>
          <div
            class="text-body-sm mt-0.5"
            :class="placeTab === 'all' ? 'text-secondary-fixed' : 'text-on-surface-variant'"
          >
            {{ tabSummaries.all.items }} Barang terdata
          </div>
        </div>
        <span class="material-symbols-outlined text-[26px] opacity-80">domain</span>
      </button>

      <button
        type="button"
        class="text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3"
        :class="
          placeTab === 'rooms'
            ? 'bg-secondary text-on-secondary border-secondary shadow-sm'
            : 'bg-surface-container-lowest border-outline-variant/80 hover:border-secondary/40 text-on-surface'
        "
        @click="setPlaceTab('rooms')"
      >
        <div>
          <div
            class="text-label-md font-label-md"
            :class="placeTab === 'rooms' ? 'text-secondary-fixed' : 'text-on-surface-variant'"
          >
            Kamar &amp; Villa
          </div>
          <div class="text-headline-sm font-headline-sm mt-1 tabular-nums">
            {{ tabSummaries.rooms.places }} Unit
          </div>
          <div
            class="text-body-sm mt-0.5"
            :class="placeTab === 'rooms' ? 'text-secondary-fixed' : 'text-on-surface-variant'"
          >
            {{ tabSummaries.rooms.items }} Barang terpasang
          </div>
        </div>
        <span class="material-symbols-outlined text-[26px] opacity-80">bed</span>
      </button>

      <button
        type="button"
        class="text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3"
        :class="
          placeTab === 'storage'
            ? 'bg-secondary text-on-secondary border-secondary shadow-sm'
            : 'bg-surface-container-lowest border-outline-variant/80 hover:border-secondary/40 text-on-surface'
        "
        @click="setPlaceTab('storage')"
      >
        <div>
          <div
            class="text-label-md font-label-md"
            :class="placeTab === 'storage' ? 'text-secondary-fixed' : 'text-on-surface-variant'"
          >
            Storage / Gudang
          </div>
          <div class="text-headline-sm font-headline-sm mt-1 tabular-nums">
            {{ tabSummaries.storage.places }} Gudang
          </div>
          <div
            class="text-body-sm mt-0.5"
            :class="placeTab === 'storage' ? 'text-secondary-fixed' : 'text-on-surface-variant'"
          >
            {{ tabSummaries.storage.items }} Barang stok
          </div>
        </div>
        <span class="material-symbols-outlined text-[26px] opacity-80">inventory_2</span>
      </button>

      <button
        type="button"
        class="text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3"
        :class="
          placeTab === 'outdoor'
            ? 'bg-secondary text-on-secondary border-secondary shadow-sm'
            : 'bg-surface-container-lowest border-outline-variant/80 hover:border-secondary/40 text-on-surface'
        "
        @click="setPlaceTab('outdoor')"
      >
        <div>
          <div
            class="text-label-md font-label-md"
            :class="placeTab === 'outdoor' ? 'text-secondary-fixed' : 'text-on-surface-variant'"
          >
            Area Outdoor (CCTV)
          </div>
          <div class="text-headline-sm font-headline-sm mt-1 tabular-nums">
            {{ tabSummaries.outdoor.places }} Area
          </div>
          <div
            class="text-body-sm mt-0.5"
            :class="placeTab === 'outdoor' ? 'text-secondary-fixed' : 'text-on-surface-variant'"
          >
            {{ tabSummaries.outdoor.items }} Unit terpasang
          </div>
        </div>
        <span class="material-symbols-outlined text-[26px] opacity-80">videocam</span>
      </button>
    </section>

    <!-- Search & Sub-Area Filter Bar -->
    <div
      class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/80"
    >
      <div class="relative flex-1 max-w-md">
        <span
          class="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        >
          search
        </span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari nama kamar, gudang, atau area CCTV outdoor..."
          class="w-full h-11 pl-10 pr-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-all"
        />
      </div>

      <div v-if="placeTab === 'all' || placeTab === 'rooms'" class="flex flex-wrap items-center gap-2">
        <button
          v-for="area in ['Semua Area', ...RESORT_AREAS]"
          :key="area"
          type="button"
          class="px-3 py-1.5 rounded-lg text-label-md font-label-md transition-all"
          :class="
            selectedArea === area
              ? 'bg-secondary text-on-secondary'
              : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high'
          "
          @click="selectedArea = area"
        >
          {{ area }}
        </button>
      </div>
    </div>

    <!-- Grid 3 x 3 Daftar Room / Storage / Area -->
    <section aria-label="Daftar Tempat Barang Grid 3x3" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-label-md font-label-md text-on-surface-variant flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px] text-secondary">grid_view</span>
          <span>
            Menampilkan
            <strong class="text-on-surface">{{ displayedRooms.length }}</strong>
            dari
            <strong class="text-on-surface">{{ filteredRooms.length }}</strong>
            lokasi (Grid 3×3)
          </span>
        </div>

        <button
          v-if="filteredRooms.length > PAGE_SIZE"
          type="button"
          class="px-3 py-1.5 rounded-lg text-label-sm font-label-sm border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface"
          @click="showAllCards = !showAllCards"
        >
          {{ showAllCards ? 'Batasi 3×3 per Halaman' : `Tampilkan Semua (${filteredRooms.length})` }}
        </button>
      </div>

      <!-- Empty Search State -->
      <div
        v-if="filteredRooms.length === 0 && !loading"
        class="p-10 rounded-xl bg-surface-container-lowest border border-outline-variant/80 text-center flex flex-col items-center justify-center gap-3"
      >
        <span class="material-symbols-outlined text-[42px] text-on-surface-variant">
          add_location_alt
        </span>
        <div>
          <h3 class="text-title-md font-title-md text-on-surface">
            {{ rooms.length === 0 ? 'Belum ada Kamar, Storage, atau Area terdaftar' : 'Belum ada lokasi ditemukan' }}
          </h3>
          <p class="text-body-sm text-on-surface-variant mt-1 max-w-md mx-auto">
            {{
              rooms.length === 0
                ? 'Buat tempat penyimpanan barang terlebih dahulu: kamar tamu (Suite/Villa), gudang (Storage), atau area pemasangan CCTV (Outdoor).'
                : 'Coba ubah kata kunci pencarian atau filter kategori tempat di atas.'
            }}
          </p>
        </div>
        <div class="flex flex-wrap justify-center gap-2 pt-1">
          <button
            type="button"
            class="h-10 px-4 rounded-lg bg-secondary text-on-secondary text-label-md font-label-md inline-flex items-center gap-1.5"
            @click="openCreateLocation('Kamar / Suite')"
          >
            <span class="material-symbols-outlined text-[18px]">meeting_room</span>
            <span>+ Kamar / Suite</span>
          </button>
          <button
            type="button"
            class="h-10 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface text-label-md font-label-md inline-flex items-center gap-1.5"
            @click="openCreateLocation('Storage / Gudang')"
          >
            <span class="material-symbols-outlined text-[18px]">inventory_2</span>
            <span>+ Storage / Gudang</span>
          </button>
          <button
            type="button"
            class="h-10 px-4 rounded-lg bg-primary-fixed text-on-primary-fixed text-label-md font-label-md inline-flex items-center gap-1.5"
            @click="openCreateLocation('Area (Outdoor / CCTV)')"
          >
            <span class="material-symbols-outlined text-[18px]">videocam</span>
            <span>+ Area Outdoor (CCTV)</span>
          </button>
        </div>
      </div>

      <!-- 3 x 3 Card Grid -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div
          v-for="room in displayedRooms"
          :key="room.id"
          role="button"
          tabindex="0"
          class="w-full h-full text-left p-4 rounded-xl transition-all duration-150 bg-surface-container-lowest flex flex-col justify-between gap-3 cursor-pointer"
          :class="
            selectedRoom?.id === room.id
              ? 'border-2 border-secondary shadow-md ring-2 ring-secondary/15'
              : 'border border-outline-variant/80 hover:border-secondary/50 hover:bg-surface-container-low/40 shadow-sm'
          "
          @click="selectRoomAndScroll(room.id)"
          @keydown.enter="selectRoomAndScroll(room.id)"
        >
          <div class="space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  :class="
                    room.area === 'Area (Outdoor / CCTV)'
                      ? 'bg-primary-fixed text-on-primary-fixed'
                      : room.area === 'Storage / Gudang'
                        ? 'bg-secondary-container/50 text-on-secondary-container'
                        : 'bg-surface-container-low text-secondary'
                  "
                >
                  <span class="material-symbols-outlined text-[21px]">{{ iconForPlace(room) }}</span>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-title-md font-title-md text-on-surface truncate">{{ room.name }}</span>
                    <span
                      v-if="selectedRoom?.id === room.id"
                      class="w-2 h-2 rounded-full bg-secondary shrink-0"
                    ></span>
                  </div>
                  <p class="text-body-sm text-on-surface-variant truncate">
                    {{ room.area }}
                  </p>
                </div>
              </div>
              <StatusBadge :status="room.status" />
            </div>

            <!-- Floor & Category Chips -->
            <div class="space-y-2">
              <div class="flex items-center gap-1 text-body-sm text-on-surface-variant">
                <span class="material-symbols-outlined text-[15px] text-secondary">location_on</span>
                <span class="truncate">{{ room.type }}{{ room.floor ? ` • ${room.floor}` : '' }}</span>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-label-sm font-label-sm"
                  :class="
                    room.hasIssue
                      ? 'bg-error-container text-on-error-container'
                      : 'bg-secondary-container/40 text-on-secondary-fixed-variant'
                  "
                >
                  <span class="material-symbols-outlined text-[14px]">devices</span>
                  <span>{{ room.device_count || 0 }} Barang</span>
                  <span v-if="room.hasIssue">• Bermasalah</span>
                </span>

                <span
                  v-for="tag in categoryPreviewForPlace(room)"
                  :key="tag"
                  class="px-2 py-0.5 rounded bg-surface-container-low text-[11px] text-on-surface-variant"
                >
                  {{ tag }}
                </span>
              </div>
            </div>
          </div>

          <div
            class="flex items-center justify-between pt-2.5 border-t border-outline-variant/50 text-body-sm text-on-surface-variant"
          >
            <span
              class="text-label-sm font-label-sm"
              :class="selectedRoom?.id === room.id ? 'text-secondary' : 'text-on-surface-variant'"
            >
              {{ selectedRoom?.id === room.id ? 'Sedang Dibuka' : 'Lihat Barang' }}
            </span>

            <div class="flex items-center gap-1 shrink-0" @click.stop>
              <button
                type="button"
                title="Edit Lokasi"
                class="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                @click="openEditLocation(room)"
              >
                <span class="material-symbols-outlined text-[16px]">edit</span>
              </button>
              <button
                type="button"
                title="Hapus Lokasi"
                class="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container/40 hover:text-error"
                @click="deleteLocation(room)"
              >
                <span class="material-symbols-outlined text-[16px]">delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination Controls (for 3x3 pages) -->
      <div
        v-if="!showAllCards && totalPages > 1"
        class="flex flex-wrap items-center justify-between gap-3 pt-1"
      >
        <span class="text-body-sm text-on-surface-variant">
          Halaman <strong class="text-on-surface">{{ currentPage }}</strong> dari
          <strong class="text-on-surface">{{ totalPages }}</strong>
        </span>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            :disabled="currentPage === 1"
            class="h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-label-md text-on-surface disabled:opacity-40 hover:bg-surface-container-low inline-flex items-center gap-1"
            @click="currentPage--"
          >
            <span class="material-symbols-outlined text-[18px]">chevron_left</span>
            <span>Prev</span>
          </button>

          <button
            v-for="p in totalPages"
            :key="p"
            type="button"
            class="w-9 h-9 rounded-lg text-label-md font-label-md transition-all"
            :class="
              currentPage === p
                ? 'bg-secondary text-on-secondary shadow-sm'
                : 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
            "
            @click="currentPage = p"
          >
            {{ p }}
          </button>

          <button
            type="button"
            :disabled="currentPage === totalPages"
            class="h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-label-md text-on-surface disabled:opacity-40 hover:bg-surface-container-low inline-flex items-center gap-1"
            @click="currentPage++"
          >
            <span>Next</span>
            <span class="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
        </div>
      </div>
    </section>

    <!-- Full-Width Selected Place Detail Panel (Below 3x3 Grid) -->
    <section
      v-if="selectedRoom"
      ref="detailSectionRef"
      class="bg-surface-container-lowest rounded-xl border border-outline-variant/80 shadow-sm overflow-hidden scroll-mt-20"
    >
      <!-- Place Header -->
      <div
        class="p-5 lg:p-6 border-b border-outline-variant/70 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
      >
        <div class="flex items-start gap-3.5">
          <div
            class="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            :class="
              selectedRoom.area === 'Area (Outdoor / CCTV)'
                ? 'bg-primary-fixed text-on-primary-fixed'
                : 'bg-secondary-container/50 text-on-secondary-container'
            "
          >
            <span class="material-symbols-outlined text-[26px]">{{ iconForPlace(selectedRoom) }}</span>
          </div>
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h3 class="text-headline-md font-headline-md text-on-surface">
                {{ selectedRoom.name }}
              </h3>
              <StatusBadge :status="selectedRoom.status" />
            </div>
            <div class="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
              <span>{{ selectedRoom.type }}</span>
              <span>•</span>
              <span class="inline-flex items-center gap-1">
                <span class="material-symbols-outlined text-[15px] text-secondary">location_on</span>
                {{ selectedRoom.area }}{{ selectedRoom.floor ? ` (${selectedRoom.floor})` : '' }}
              </span>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            class="h-11 px-4 rounded-lg bg-secondary text-on-secondary text-label-md lg:text-label-lg font-label-lg inline-flex items-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all"
            @click="openAddDeviceToPlace"
          >
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>
              {{
                selectedRoom.area === 'Area (Outdoor / CCTV)'
                  ? 'Pasang CCTV / Perangkat di Area'
                  : 'Tambah Barang ke Tempat Ini'
              }}
            </span>
          </button>
          <button
            type="button"
            class="h-11 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface text-label-md lg:text-label-lg font-label-lg inline-flex items-center gap-2 hover:bg-surface-container-low active:scale-[0.98] transition-all"
            @click="goMutateFirstDevice"
          >
            <span class="material-symbols-outlined text-[18px]">swap_horiz</span>
            <span>Mutasi Barang</span>
          </button>
        </div>
      </div>

      <!-- Category Filter Bar Inside Selected Location -->
      <div
        v-if="selectedRoom.devices.length > 0"
        class="px-5 py-3 bg-surface-container-low/50 border-b border-outline-variant/60 flex flex-wrap items-center gap-2"
      >
        <span class="text-label-sm font-label-sm text-on-surface-variant mr-1">ISI TEMPAT:</span>
        <button
          type="button"
          class="px-3 py-1 rounded-full text-label-sm font-label-sm transition-all"
          :class="
            detailCategoryFilter === 'Semua'
              ? 'bg-secondary text-on-secondary'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant'
          "
          @click="detailCategoryFilter = 'Semua'"
        >
          Semua ({{ selectedRoom.devices.length }})
        </button>
        <button
          v-for="item in selectedRoomCategoryCounts"
          :key="item.category"
          type="button"
          class="px-3 py-1 rounded-full text-label-sm font-label-sm transition-all"
          :class="
            detailCategoryFilter === item.category
              ? 'bg-secondary text-on-secondary'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant'
          "
          @click="detailCategoryFilter = item.category"
        >
          {{ item.category }} ({{ item.count }})
        </button>
      </div>

      <!-- Empty Place State -->
      <div v-if="selectedRoom.devices.length === 0" class="p-10 text-center space-y-3">
        <span class="material-symbols-outlined text-[38px] text-on-surface-variant">
          {{ selectedRoom.area === 'Area (Outdoor / CCTV)' ? 'videocam_off' : 'devices_other' }}
        </span>
        <div>
          <p class="text-title-md text-on-surface">
            Belum ada barang di {{ selectedRoom.name }}
          </p>
          <p class="text-body-sm text-on-surface-variant mt-1">
            {{
              selectedRoom.area === 'Area (Outdoor / CCTV)'
                ? 'Tambahkan unit CCTV Outdoor atau perangkat jaringan yang terpasang di area ini.'
                : 'Tambahkan barang baru atau lakukan mutasi perangkat ke lokasi ini.'
            }}
          </p>
        </div>
        <button
          type="button"
          class="h-10 px-4 rounded-lg bg-secondary text-on-secondary text-label-md inline-flex items-center gap-1.5"
          @click="openAddDeviceToPlace"
        >
          <span class="material-symbols-outlined text-[18px]">add</span>
          <span>Tambah Barang Sekarang</span>
        </button>
      </div>

      <!-- Device List Table inside Place -->
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-surface-container-low/70 border-b border-outline-variant/70 text-label-sm font-label-sm text-on-surface-variant uppercase"
            >
              <th class="py-3 px-4">Barang / Perangkat</th>
              <th class="py-3 px-4">Serial Number</th>
              <th class="py-3 px-4">Kategori</th>
              <th class="py-3 px-4">Kondisi</th>
              <th class="py-3 px-4 text-right">Aksi Cepat</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="dev in filteredRoomDevices"
              :key="dev.id"
              class="border-b border-outline-variant/60 last:border-b-0 hover:bg-secondary-container/15 transition-colors cursor-default"
              @mouseenter="showDeviceHover(dev, selectedRoom, $event)"
              @mousemove="moveDeviceHover($event)"
              @mouseleave="hideDeviceHover()"
            >
              <td class="py-3.5 px-4">
                <div class="flex items-start gap-3">
                  <div
                    class="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary shrink-0 mt-0.5"
                  >
                    <span class="material-symbols-outlined text-[20px]">{{ dev.icon }}</span>
                  </div>
                  <div>
                    <div class="text-label-lg font-label-lg text-on-surface">{{ dev.name }}</div>
                    <div
                      v-if="dev.lynk_capable"
                      class="text-body-sm mt-0.5 flex items-center gap-1"
                      :class="dev.lynk_status === 'Synced' ? 'text-secondary' : 'text-error'"
                    >
                      <span class="material-symbols-outlined text-[14px]">
                        {{ dev.lynk_status === 'Synced' ? 'cloud_done' : 'cloud_off' }}
                      </span>
                      <span>LYNK Cloud: {{ dev.lynk_status }}</span>
                    </div>
                    <div v-else-if="dev.notes" class="text-body-sm text-on-surface-variant mt-0.5">
                      {{ dev.notes }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="py-3.5 px-4">
                <span
                  class="font-mono-tabular text-body-sm text-on-surface bg-surface-container-low px-2 py-1 rounded border border-outline-variant/50"
                >
                  {{ dev.sn || 'Tanpa SN' }}
                </span>
              </td>
              <td class="py-3.5 px-4 text-body-md text-on-surface-variant">{{ dev.category }}</td>
              <td class="py-3.5 px-4">
                <StatusBadge :status="dev.condition" dot />
              </td>
              <td class="py-3.5 px-4 text-right" @mouseenter="hideDeviceHoverNow()">
                <div class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    class="px-2.5 py-1.5 rounded-lg text-label-md bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low"
                    @click="router.push({ path: '/mutasi', query: { deviceId: String(dev.id) } })"
                  >
                    Mutasi
                  </button>
                  <button
                    type="button"
                    title="Edit Perangkat"
                    class="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                    @click="openEditDevice(dev)"
                  >
                    <span class="material-symbols-outlined text-[18px]">edit</span>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Modal Tambah / Edit Lokasi (Room, Storage, Area Outdoor CCTV) -->
    <div
      v-if="showLocationModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary-container/50 backdrop-blur-sm"
      @click.self="showLocationModal = false"
    >
      <div
        class="w-full max-w-xl bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div class="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
          <div>
            <h3 class="text-headline-sm font-headline-sm text-on-surface">
              {{ editingRoomId ? 'Edit Tempat Barang / Area' : 'Tambah Tempat Barang / Area Baru' }}
            </h3>
            <p class="text-body-sm text-on-surface-variant">
              Pilih kategori lokasi: Kamar, Villa, Storage Gudang, atau Area Outdoor (CCTV).
            </p>
          </div>
          <button
            type="button"
            class="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
            @click="showLocationModal = false"
          >
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <form class="p-5 space-y-4 overflow-y-auto" @submit.prevent="saveLocation">
          <!-- 4 Location Type Cards -->
          <div class="grid grid-cols-2 gap-2.5">
            <button
              v-for="item in locationKinds"
              :key="item.key"
              type="button"
              class="p-3 rounded-xl border text-left transition-all flex items-start gap-2.5"
              :class="
                locationForm.kind === item.key
                  ? 'border-secondary bg-secondary-container/30 text-on-surface'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
              "
              @click="setLocationKind(item.key)"
            >
              <span
                class="material-symbols-outlined text-[20px] shrink-0 mt-0.5"
                :class="locationForm.kind === item.key ? 'text-secondary' : 'text-on-surface-variant'"
              >
                {{ item.icon }}
              </span>
              <div class="min-w-0">
                <div class="text-label-md font-label-md text-on-surface">{{ item.label }}</div>
                <div class="text-[11px] text-on-surface-variant truncate">{{ item.desc }}</div>
              </div>
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                {{
                  locationForm.kind === 'Area (Outdoor / CCTV)'
                    ? 'Nama Area Outdoor'
                    : locationForm.kind === 'Storage / Gudang'
                      ? 'Nama Gudang / Storage'
                      : 'Nama Kamar / Villa'
                }}
              </label>
              <input
                v-model="locationForm.name"
                type="text"
                required
                :placeholder="
                  locationForm.kind === 'Area (Outdoor / CCTV)'
                    ? 'cth: Area Parkir Utama / Gerbang Utara'
                    : locationForm.kind === 'Storage / Gudang'
                      ? 'cth: Gudang IT'
                      : 'cth: Suite 104 / Villa 05'
                "
                class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              />
            </div>

            <div>
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                Area / Zona Utama
              </label>
              <select
                v-model="locationForm.area"
                class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              >
                <option v-for="area in RESORT_AREAS" :key="area" :value="area">{{ area }}</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                Tipe / Fungsi Tempat
              </label>
              <input
                v-model="locationForm.type"
                type="text"
                placeholder="cth: Area Pemasangan CCTV Outdoor"
                class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              />
            </div>

            <div>
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                {{ locationForm.kind === 'Area (Outdoor / CCTV)' ? 'Titik / Sektor' : 'Lantai / Zona' }}
              </label>
              <input
                v-model="locationForm.floor"
                type="text"
                :placeholder="locationForm.kind === 'Area (Outdoor / CCTV)' ? 'cth: Sektor Gerbang Barat' : 'cth: Lantai 1'"
                class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              />
            </div>

            <div>
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                Status Lokasi
              </label>
              <select
                v-model="locationForm.status"
                class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              >
                <option value="Vacant">Vacant</option>
                <option value="Occupied">Occupied</option>
                <option value="Storage">Storage</option>
                <option value="Outdoor">Outdoor (CCTV/Area)</option>
              </select>
            </div>
          </div>

          <div class="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              class="h-11 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-label-lg text-on-surface hover:bg-surface-container-low"
              @click="showLocationModal = false"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="savingLocation"
              class="h-11 px-5 rounded-lg bg-secondary text-on-secondary text-label-lg font-label-lg hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-2"
            >
              <span class="material-symbols-outlined text-[18px]">save</span>
              <span>{{ savingLocation ? 'Menyimpan...' : 'Simpan Lokasi' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <DeviceModal
      :open="showDeviceModal"
      :rooms="rooms"
      :device="editingDevice"
      :default-room-id="selectedRoom?.id || ''"
      :default-category="selectedRoom?.area === 'Area (Outdoor / CCTV)' ? 'CCTV' : ''"
      @close="showDeviceModal = false"
      @saved="loadData"
    />
  </div>
</template>
