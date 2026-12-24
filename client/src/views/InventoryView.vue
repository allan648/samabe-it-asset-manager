<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../services/api';
import { RESORT_AREAS, formatTimeWita } from '../utils/formatters';
import { useCategories } from '../composables/useCategories';
import { useToast } from '../composables/useToast';
import { useDeviceHover } from '../composables/useDeviceHover';
import StatusBadge from '../components/common/StatusBadge.vue';
import DeviceModal from '../components/modals/DeviceModal.vue';

const route = useRoute();
const router = useRouter();
const { categoryNames, loadCategories } = useCategories();
const { showToast } = useToast();
const { show: showDeviceHover, move: moveDeviceHover, hide: hideDeviceHover, hideNow: hideDeviceHoverNow } = useDeviceHover();

const loading = ref(true);
const devices = ref([]);
const rooms = ref([]);

const viewMode = ref('quantity'); // 'quantity' | 'units'
const expandedGroups = ref(new Set());

const searchQuery = ref('');
const selectedArea = ref(String(route.query.area || 'Semua'));
const selectedCategory = ref(String(route.query.category || 'Semua'));
const selectedCondition = ref(String(route.query.condition || 'Semua'));

const showDeviceModal = ref(false);
const editingDevice = ref(null);
const prefillCategory = ref('');
const prefillName = ref('');
const confirmDeleteId = ref(null);

const categoryChips = computed(() => ['Semua', ...categoryNames.value]);

async function loadData() {
  loading.value = true;
  try {
    const [devRes, roomRes] = await Promise.all([
      api.getDevices(),
      api.getRooms(),
      loadCategories(true)
    ]);
    devices.value = devRes.devices || [];
    rooms.value = roomRes.rooms || [];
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
    if (q.area) selectedArea.value = String(q.area);
    if (q.category) selectedCategory.value = String(q.category);
    if (q.condition) selectedCondition.value = String(q.condition);
  }
);

const filteredDevices = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return devices.value.filter((d) => {
    const matchesCategory = selectedCategory.value === 'Semua' || d.category === selectedCategory.value;
    const matchesArea = selectedArea.value === 'Semua' || d.room_area === selectedArea.value;
    const matchesCondition = selectedCondition.value === 'Semua' || d.condition === selectedCondition.value;
    const matchesSearch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      (d.sn || '').toLowerCase().includes(q) ||
      d.room_name.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q);
    return matchesCategory && matchesArea && matchesCondition && matchesSearch;
  });
});

// Quantity summary KPIs
const qtyStats = computed(() => {
  const list = filteredDevices.value;
  let installed = 0;
  let storageNormal = 0;
  let issues = 0;

  for (const d of list) {
    if (d.condition !== 'Normal') {
      issues++;
    }
    if (d.room_area === 'Storage / Gudang') {
      if (d.condition === 'Normal') storageNormal++;
    } else {
      installed++;
    }
  }

  return {
    total: list.length,
    installed,
    storageNormal,
    issues
  };
});

// Group devices by model name + category to focus on Quantity
const groupedQuantities = computed(() => {
  const map = new Map();

  for (const d of filteredDevices.value) {
    const key = `${d.category}::${d.name.trim().toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: d.name,
        category: d.category,
        icon: d.icon,
        totalQty: 0,
        installedQty: 0,
        storageQty: 0,
        repairQty: 0,
        damagedQty: 0,
        units: []
      });
    }
    const g = map.get(key);
    g.totalQty += 1;
    if (d.room_area === 'Storage / Gudang') {
      if (d.condition === 'Normal') g.storageQty += 1;
    } else {
      g.installedQty += 1;
    }
    if (d.condition === 'Dalam Perbaikan') g.repairQty += 1;
    if (d.condition === 'Rusak') g.damagedQty += 1;
    g.units.push(d);
  }

  return Array.from(map.values())
    .map((g) => {
      let stockLabel = 'Stok Aman';
      let stockTone = 'bg-secondary-container/60 text-on-secondary-fixed-variant';
      if (g.storageQty === 0) {
        stockLabel = 'Gudang Kosong';
        stockTone = 'bg-surface-container-low text-on-surface-variant border border-outline-variant';
      } else if (g.storageQty === 1) {
        stockLabel = 'Stok Menipis';
        stockTone = 'bg-tertiary-fixed text-on-tertiary-fixed-variant';
      }
      return {
        ...g,
        stockLabel,
        stockTone
      };
    })
    .sort((a, b) => b.totalQty - a.totalQty || a.name.localeCompare(b.name));
});

function toggleGroup(key) {
  const next = new Set(expandedGroups.value);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  expandedGroups.value = next;
}

function openCreateDevice(preset = null) {
  editingDevice.value = null;
  prefillName.value = preset?.name || '';
  prefillCategory.value = preset?.category || '';
  showDeviceModal.value = true;
}

function openEditDevice(dev) {
  editingDevice.value = dev;
  prefillName.value = '';
  prefillCategory.value = '';
  showDeviceModal.value = true;
}

async function handleToggleSync(dev) {
  try {
    const res = await api.toggleDeviceSync(dev.id);
    const idx = devices.value.findIndex((d) => d.id === dev.id);
    if (idx !== -1) devices.value[idx] = res.device;
    showToast(`Status LYNK Cloud ${res.device.name}: ${res.device.lynk_status}.`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleDeleteDevice(id) {
  try {
    await api.deleteDevice(id);
    devices.value = devices.value.filter((d) => d.id !== id);
    confirmDeleteId.value = null;
    showToast('Perangkat berhasil dihapus dari inventaris.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h2 class="text-headline-lg font-headline-lg text-on-surface">Inventaris Aset (Quantity)</h2>
        <p class="text-body-md font-body-md text-on-surface-variant mt-1">
          Pantau jumlah total stok gudang, unit terpasang di kamar &amp; area outdoor, serta status kondisi per model barang.
        </p>
      </div>

      <!-- Mode Switcher & Total Pill -->
      <div class="flex flex-wrap items-center gap-2.5">
        <div
          class="inline-flex items-center p-1 rounded-xl bg-surface-container-low border border-outline-variant/80 gap-1"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="viewMode === 'quantity'"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-label-md font-label-md transition-all"
            :class="
              viewMode === 'quantity'
                ? 'bg-surface-container-lowest text-secondary shadow-sm border border-outline-variant/60'
                : 'text-on-surface-variant hover:text-on-surface'
            "
            @click="viewMode = 'quantity'"
          >
            <span class="material-symbols-outlined text-[17px]">stacked_bar_chart</span>
            <span>Rekap Quantity</span>
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="viewMode === 'units'"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-label-md font-label-md transition-all"
            :class="
              viewMode === 'units'
                ? 'bg-surface-container-lowest text-secondary shadow-sm border border-outline-variant/60'
                : 'text-on-surface-variant hover:text-on-surface'
            "
            @click="viewMode = 'units'"
          >
            <span class="material-symbols-outlined text-[17px]">tag</span>
            <span>Detail Unit (SN)</span>
          </button>
        </div>

        <RouterLink
          to="/kamar"
          class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-label-md text-on-surface hover:bg-surface-container-low"
        >
          <span class="material-symbols-outlined text-[17px] text-secondary">domain</span>
          <span>Lihat Tempat Barang</span>
        </RouterLink>
      </div>
    </div>

    <!-- Quantity KPI Summary Cards -->
    <section aria-label="Ringkasan Quantity Inventaris" class="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
      <div class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm">
        <div class="text-label-md font-label-md text-on-surface-variant">Total Quantity</div>
        <div class="mt-2 flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-on-surface tabular-nums">
            {{ loading ? '—' : qtyStats.total }}
          </span>
          <span class="text-label-sm font-label-sm text-secondary bg-secondary-container/50 px-2 py-0.5 rounded-full">
            {{ groupedQuantities.length }} Jenis
          </span>
        </div>
      </div>

      <div class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm">
        <div class="text-label-md font-label-md text-on-surface-variant">Terpasang (Kamar &amp; Area)</div>
        <div class="mt-2 flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-on-surface tabular-nums">
            {{ loading ? '—' : qtyStats.installed }}
          </span>
          <span class="material-symbols-outlined text-secondary text-[22px]">meeting_room</span>
        </div>
      </div>

      <div class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm">
        <div class="text-label-md font-label-md text-on-surface-variant">Stok Gudang (Ready)</div>
        <div class="mt-2 flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-secondary tabular-nums">
            {{ loading ? '—' : qtyStats.storageNormal }}
          </span>
          <span class="material-symbols-outlined text-secondary text-[22px]">inventory_2</span>
        </div>
      </div>

      <div class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 shadow-sm">
        <div class="text-label-md font-label-md text-on-surface-variant">Perbaikan / Rusak</div>
        <div class="mt-2 flex items-baseline justify-between">
          <span
            class="text-headline-lg font-headline-lg tabular-nums"
            :class="qtyStats.issues > 0 ? 'text-error' : 'text-on-surface'"
          >
            {{ loading ? '—' : qtyStats.issues }}
          </span>
          <span class="material-symbols-outlined text-error text-[22px]">build_circle</span>
        </div>
      </div>
    </section>

    <!-- Toolbar -->
    <section
      class="bg-surface-container-lowest border border-outline-variant rounded-xl p-3.5 lg:p-4 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3"
    >
      <div class="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div class="flex items-center gap-2 flex-1">
          <div class="relative flex-1 min-w-[200px]">
            <span
              class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]"
            >
              search
            </span>
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Cari nama barang, kategori, SN, atau lokasi..."
              class="w-full h-11 pl-10 pr-4 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md text-on-surface placeholder:text-on-surface-variant/80 focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-all"
            />
          </div>

        </div>

        <div class="flex items-center gap-2">
          <select
            v-model="selectedArea"
            aria-label="Filter Area"
            class="flex-1 sm:flex-none h-11 pl-3 pr-8 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md text-on-surface focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 cursor-pointer"
          >
            <option value="Semua">Semua Area</option>
            <option v-for="area in RESORT_AREAS" :key="area" :value="area">{{ area }}</option>
          </select>

          <select
            v-model="selectedCondition"
            aria-label="Filter Kondisi"
            class="flex-1 sm:flex-none h-11 pl-3 pr-8 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-md text-on-surface focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 cursor-pointer"
          >
            <option value="Semua">Semua Kondisi</option>
            <option value="Normal">Normal</option>
            <option value="Dalam Perbaikan">Dalam Perbaikan</option>
            <option value="Rusak">Rusak</option>
          </select>
        </div>
      </div>

      <button
        type="button"
        class="hidden sm:inline-flex h-11 px-5 bg-secondary text-on-secondary rounded-lg text-label-lg font-label-lg hover:bg-on-secondary-container active:scale-[0.98] transition-all items-center justify-center gap-2 shrink-0 shadow-sm"
        @click="openCreateDevice()"
      >
        <span class="material-symbols-outlined text-[20px]">add</span>
        <span>Tambah Stok / Unit</span>
      </button>
    </section>

    <!-- Category Filter Chips -->
    <section
      aria-label="Filter Kategori Perangkat"
      class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
    >
      <button
        v-for="cat in categoryChips"
        :key="cat"
        type="button"
        class="shrink-0 px-4 py-1.5 rounded-full text-label-md font-label-md transition-all active:scale-95"
        :class="
          selectedCategory === cat
            ? 'bg-secondary text-on-secondary'
            : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low'
        "
        @click="selectedCategory = cat"
      >
        {{ cat }}
      </button>
    </section>

    <!-- VIEW MODE 1: REKAP QUANTITY PER MODEL / BARANG -->
    <template v-if="viewMode === 'quantity'">
      <!-- Desktop Quantity Table -->
      <section
        class="hidden md:block bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden"
      >
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-container-low border-b border-outline-variant">
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant">Model / Jenis Barang</th>
                <th class="py-3.5 px-4 text-label-md font-label-md text-on-surface-variant text-center">Total Qty</th>
                <th class="py-3.5 px-4 text-label-md font-label-md text-on-surface-variant text-center">Terpasang</th>
                <th class="py-3.5 px-4 text-label-md font-label-md text-on-surface-variant text-center">Stok Gudang</th>
                <th class="py-3.5 px-4 text-label-md font-label-md text-on-surface-variant text-center">Bermasalah</th>
                <th class="py-3.5 px-4 text-label-md font-label-md text-on-surface-variant">Status Stok</th>
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline-variant">
              <template v-for="group in groupedQuantities" :key="group.key">
                <tr class="hover:bg-surface-container-low/60 transition-colors">
                  <td class="py-4 px-5">
                    <div class="flex items-center gap-3">
                      <div
                        class="w-9 h-9 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-center text-secondary shrink-0"
                      >
                        <span class="material-symbols-outlined text-[20px]">{{ group.icon }}</span>
                      </div>
                      <div>
                        <div class="text-title-md font-title-md text-on-surface">{{ group.name }}</div>
                        <div class="text-body-sm text-on-surface-variant">{{ group.category }}</div>
                      </div>
                    </div>
                  </td>
                  <td class="py-4 px-4 text-center">
                    <span class="font-headline-sm text-headline-sm text-on-surface tabular-nums">
                      {{ group.totalQty }}
                    </span>
                  </td>
                  <td class="py-4 px-4 text-center font-mono-tabular text-body-md text-on-surface">
                    {{ group.installedQty }}
                  </td>
                  <td class="py-4 px-4 text-center font-mono-tabular text-body-md font-semibold text-secondary">
                    {{ group.storageQty }}
                  </td>
                  <td class="py-4 px-4 text-center">
                    <span
                      v-if="group.repairQty + group.damagedQty > 0"
                      class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container text-label-sm font-mono-tabular"
                    >
                      {{ group.repairQty + group.damagedQty }} unit
                    </span>
                    <span v-else class="text-body-sm text-on-surface-variant">0</span>
                  </td>
                  <td class="py-4 px-4">
                    <span
                      class="inline-flex items-center h-6 px-2.5 rounded-full text-label-sm font-label-sm whitespace-nowrap"
                      :class="group.stockTone"
                    >
                      {{ group.stockLabel }}
                    </span>
                  </td>
                  <td class="py-4 px-5 text-right">
                    <div class="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        class="px-2.5 py-1.5 rounded-lg bg-secondary/10 text-secondary hover:bg-secondary/20 text-label-sm font-label-md inline-flex items-center gap-1"
                        @click="openCreateDevice({ name: group.name, category: group.category })"
                      >
                        <span class="material-symbols-outlined text-[15px]">add</span>
                        <span>Qty</span>
                      </button>
                      <button
                        type="button"
                        class="px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-label-sm font-label-md text-on-surface hover:bg-surface-container-low inline-flex items-center gap-1"
                        @click="toggleGroup(group.key)"
                      >
                        <span>{{ expandedGroups.has(group.key) ? 'Tutup' : `Unit (${group.totalQty})` }}</span>
                        <span class="material-symbols-outlined text-[16px]">
                          {{ expandedGroups.has(group.key) ? 'expand_less' : 'expand_more' }}
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>

                <!-- Expanded Individual Units Sub-Table -->
                <tr v-if="expandedGroups.has(group.key)" class="bg-surface-container-low/50">
                  <td colspan="7" class="px-6 py-3">
                    <div class="rounded-xl border border-outline-variant/80 bg-surface-container-lowest overflow-hidden">
                      <table class="w-full text-left border-collapse text-body-sm">
                        <thead>
                          <tr class="bg-surface-container-low/80 border-b border-outline-variant/70 text-label-sm text-on-surface-variant uppercase">
                            <th class="py-2.5 px-4">Serial Number</th>
                            <th class="py-2.5 px-4">Tempat Barang</th>
                            <th class="py-2.5 px-4">Area</th>
                            <th class="py-2.5 px-4">Kondisi</th>
                            <th class="py-2.5 px-4">Catatan</th>
                            <th class="py-2.5 px-4 text-right">Aksi Unit</th>
                          </tr>
                        </thead>
                        <tbody class="divide-y divide-outline-variant/50">
                          <tr
                            v-for="unit in group.units"
                            :key="unit.id"
                            class="hover:bg-secondary-container/15 transition-colors cursor-default"
                            @mouseenter="showDeviceHover(unit, null, $event)"
                            @mousemove="moveDeviceHover($event)"
                            @mouseleave="hideDeviceHover()"
                          >
                            <td class="py-2.5 px-4 font-mono-tabular text-on-surface">{{ unit.sn || 'Tanpa SN' }}</td>
                            <td class="py-2.5 px-4">
                              <RouterLink
                                :to="{ path: '/kamar', query: { room: unit.room_id } }"
                                class="font-semibold text-secondary hover:underline"
                              >
                                {{ unit.room_name }}
                              </RouterLink>
                            </td>
                            <td class="py-2.5 px-4 text-on-surface-variant">{{ unit.room_area }}</td>
                            <td class="py-2.5 px-4">
                              <StatusBadge :status="unit.condition" dot />
                            </td>
                            <td class="py-2.5 px-4 text-on-surface-variant max-w-xs truncate">
                              {{ unit.notes || '—' }}
                            </td>
                            <td class="py-2.5 px-4 text-right" @mouseenter="hideDeviceHoverNow()">
                              <div v-if="confirmDeleteId === unit.id" class="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  class="px-2 py-1 rounded bg-error text-on-error text-label-sm"
                                  @click="handleDeleteDevice(unit.id)"
                                >
                                  Hapus
                                </button>
                                <button
                                  type="button"
                                  class="px-2 py-1 rounded bg-surface-container-low text-on-surface text-label-sm"
                                  @click="confirmDeleteId = null"
                                >
                                  Batal
                                </button>
                              </div>
                              <div v-else class="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  class="px-2 py-1 rounded border border-outline-variant bg-surface-container-lowest text-label-sm hover:bg-surface-container-low"
                                  @click="router.push({ path: '/mutasi', query: { deviceId: String(unit.id) } })"
                                >
                                  Mutasi
                                </button>
                                <button
                                  type="button"
                                  class="p-1 rounded text-on-surface-variant hover:text-on-surface"
                                  title="Edit"
                                  @click="openEditDevice(unit)"
                                >
                                  <span class="material-symbols-outlined text-[16px]">edit</span>
                                </button>
                                <button
                                  type="button"
                                  class="p-1 rounded text-on-surface-variant hover:text-error"
                                  title="Hapus"
                                  @click="confirmDeleteId = unit.id"
                                >
                                  <span class="material-symbols-outlined text-[16px]">delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <div v-if="groupedQuantities.length === 0 && !loading" class="py-12 px-6 text-center space-y-3">
          <span class="material-symbols-outlined text-on-surface-variant text-[38px]">inventory_2</span>
          <div>
            <p class="text-title-md font-title-md text-on-surface">
              {{ devices.length === 0 ? 'Belum ada stok atau perangkat tercatat' : 'Perangkat tidak ditemukan' }}
            </p>
            <p class="text-body-sm text-on-surface-variant mt-1">
              {{
                devices.length === 0
                  ? 'Mulai tambahkan unit atau stok barang ke inventaris resort.'
                  : 'Coba ubah kata kunci pencarian atau filter Anda.'
              }}
            </p>
          </div>
          <button
            v-if="devices.length === 0"
            type="button"
            class="h-10 px-4 rounded-lg bg-secondary text-on-secondary text-label-md font-label-md inline-flex items-center gap-1.5"
            @click="openCreateDevice()"
          >
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>Tambah Perangkat Pertama</span>
          </button>
        </div>
      </section>

      <!-- Mobile Quantity Cards -->
      <section class="md:hidden space-y-3">
        <article
          v-for="group in groupedQuantities"
          :key="group.key"
          class="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 space-y-3"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary shrink-0">
                <span class="material-symbols-outlined text-[20px]">{{ group.icon }}</span>
              </div>
              <div>
                <h3 class="font-title-md text-title-md text-on-surface leading-snug">{{ group.name }}</h3>
                <p class="text-body-sm text-on-surface-variant">{{ group.category }}</p>
              </div>
            </div>
            <span class="inline-flex items-center h-6 px-2.5 rounded-full text-label-sm" :class="group.stockTone">
              {{ group.stockLabel }}
            </span>
          </div>

          <div class="grid grid-cols-3 gap-2 text-center bg-surface-container-low/70 rounded-lg p-2.5">
            <div>
              <div class="text-[11px] text-on-surface-variant">Total Qty</div>
              <div class="text-title-md font-bold text-on-surface tabular-nums">{{ group.totalQty }}</div>
            </div>
            <div>
              <div class="text-[11px] text-on-surface-variant">Terpasang</div>
              <div class="text-title-md font-bold text-on-surface tabular-nums">{{ group.installedQty }}</div>
            </div>
            <div>
              <div class="text-[11px] text-on-surface-variant">Di Gudang</div>
              <div class="text-title-md font-bold text-secondary tabular-nums">{{ group.storageQty }}</div>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              class="px-3 py-1.5 rounded-lg bg-secondary/10 text-secondary text-label-md font-label-md"
              @click="openCreateDevice({ name: group.name, category: group.category })"
            >
              + Tambah Qty
            </button>
            <button
              type="button"
              class="px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface text-label-md font-label-md inline-flex items-center gap-1"
              @click="toggleGroup(group.key)"
            >
              <span>{{ expandedGroups.has(group.key) ? 'Tutup Unit' : `Lihat ${group.totalQty} Unit` }}</span>
              <span class="material-symbols-outlined text-[16px]">
                {{ expandedGroups.has(group.key) ? 'expand_less' : 'expand_more' }}
              </span>
            </button>
          </div>

          <div v-if="expandedGroups.has(group.key)" class="pt-2 border-t border-outline-variant/60 space-y-2">
            <div
              v-for="unit in group.units"
              :key="unit.id"
              class="p-2.5 rounded-lg bg-surface-container-low/60 border border-outline-variant/50 flex items-center justify-between gap-2"
            >
              <div class="min-w-0">
                <div class="font-mono-tabular text-body-sm font-medium text-on-surface truncate">
                  {{ unit.sn || 'Tanpa SN' }}
                </div>
                <div class="text-[11px] text-on-surface-variant truncate">
                  {{ unit.room_name }} • {{ unit.condition }}
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  class="px-2 py-1 rounded bg-surface-container-lowest border border-outline-variant text-[11px] font-semibold"
                  @click="router.push({ path: '/mutasi', query: { deviceId: String(unit.id) } })"
                >
                  Mutasi
                </button>
                <button
                  type="button"
                  class="p-1 text-on-surface-variant"
                  @click="openEditDevice(unit)"
                >
                  <span class="material-symbols-outlined text-[16px]">edit</span>
                </button>
              </div>
            </div>
          </div>
        </article>

        <div
          v-if="groupedQuantities.length === 0 && !loading"
          class="py-10 px-4 text-center bg-surface-container-lowest border border-outline-variant rounded-xl space-y-2"
        >
          <span class="material-symbols-outlined text-on-surface-variant text-[32px]">inventory_2</span>
          <p class="text-title-md text-on-surface">
            {{ devices.length === 0 ? 'Belum ada data inventaris' : 'Perangkat tidak ditemukan' }}
          </p>
        </div>
      </section>
    </template>

    <!-- VIEW MODE 2: DETAIL UNIT (SN) -->
    <template v-else>
      <section
        class="hidden md:block bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden"
      >
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-container-low border-b border-outline-variant">
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant">Perangkat</th>
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant">Serial Number</th>
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant">Tempat Barang</th>
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant">Kondisi</th>
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant">LYNK Cloud</th>
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant">Diperbarui</th>
                <th class="py-3.5 px-5 text-label-md font-label-md text-on-surface-variant text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline-variant">
              <tr
                v-for="dev in filteredDevices"
                :key="dev.id"
                class="hover:bg-secondary-container/15 transition-colors cursor-default"
                @mouseenter="showDeviceHover(dev, null, $event)"
                @mousemove="moveDeviceHover($event)"
                @mouseleave="hideDeviceHover()"
              >
                <td class="py-4 px-5">
                  <div class="flex items-center gap-3">
                    <div
                      class="w-9 h-9 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-center shrink-0 text-secondary"
                    >
                      <span class="material-symbols-outlined text-[20px]">{{ dev.icon }}</span>
                    </div>
                    <div>
                      <div class="text-title-md font-title-md text-on-surface">{{ dev.name }}</div>
                      <div class="text-body-sm text-on-surface-variant">{{ dev.category }} • {{ dev.room_area }}</div>
                    </div>
                  </div>
                </td>
                <td class="py-4 px-5 font-mono-tabular text-body-md text-on-surface">{{ dev.sn || 'Tanpa SN' }}</td>
                <td class="py-4 px-5">
                  <RouterLink
                    :to="{ path: '/kamar', query: { room: dev.room_id } }"
                    class="inline-flex items-center px-2.5 py-1 rounded-md bg-surface-container-low hover:bg-secondary-container/40 border border-outline-variant text-label-md text-on-surface"
                  >
                    {{ dev.room_name }}
                  </RouterLink>
                </td>
                <td class="py-4 px-5"><StatusBadge :status="dev.condition" dot /></td>
                <td class="py-4 px-5">
                  <button
                    v-if="dev.lynk_capable"
                    type="button"
                    class="inline-flex items-center gap-1.5 text-label-md hover:underline"
                    :class="dev.lynk_status === 'Synced' ? 'text-secondary' : 'text-error'"
                    @click="handleToggleSync(dev)"
                  >
                    <span class="material-symbols-outlined text-[16px]">
                      {{ dev.lynk_status === 'Synced' ? 'cloud_done' : 'cloud_off' }}
                    </span>
                    <span>{{ dev.lynk_status }}</span>
                  </button>
                  <span v-else class="text-body-sm text-on-surface-variant">—</span>
                </td>
                <td class="py-4 px-5 text-body-sm text-on-surface-variant whitespace-nowrap">
                  {{ formatTimeWita(dev.updated_at) }}
                </td>
                <td class="py-4 px-5 text-right" @mouseenter="hideDeviceHoverNow()">
                  <div v-if="confirmDeleteId === dev.id" class="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      class="px-2.5 py-1 rounded-md bg-error text-on-error text-label-sm"
                      @click="handleDeleteDevice(dev.id)"
                    >
                      Hapus
                    </button>
                    <button
                      type="button"
                      class="px-2 py-1 rounded-md bg-surface-container-low text-on-surface text-label-sm"
                      @click="confirmDeleteId = null"
                    >
                      Batal
                    </button>
                  </div>
                  <div v-else class="inline-flex items-center gap-1">
                    <button
                      type="button"
                      class="px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-label-sm hover:bg-surface-container-low"
                      @click="router.push({ path: '/mutasi', query: { deviceId: String(dev.id) } })"
                    >
                      Mutasi
                    </button>
                    <button
                      type="button"
                      class="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                      @click="openEditDevice(dev)"
                    >
                      <span class="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      type="button"
                      class="p-1.5 rounded-lg text-on-surface-variant hover:text-error"
                      @click="confirmDeleteId = dev.id"
                    >
                      <span class="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="filteredDevices.length === 0 && !loading" class="py-12 px-6 text-center">
          <span class="material-symbols-outlined text-on-surface-variant text-[36px] mb-2">inventory_2</span>
          <p class="text-title-md text-on-surface">Unit perangkat tidak ditemukan</p>
        </div>
      </section>

      <section class="md:hidden space-y-3">
        <article
          v-for="dev in filteredDevices"
          :key="dev.id"
          class="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 space-y-2.5"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="font-title-md text-title-md text-on-surface">{{ dev.name }}</h3>
              <p class="text-body-sm text-on-surface-variant">{{ dev.category }} • {{ dev.room_area }}</p>
            </div>
            <StatusBadge :status="dev.condition" dot />
          </div>
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="font-mono-tabular text-[12px] bg-surface-container-low px-2.5 py-1 rounded-lg">
              {{ dev.sn ? `SN: ${dev.sn}` : 'Tanpa SN' }}
            </span>
            <RouterLink
              :to="{ path: '/kamar', query: { room: dev.room_id } }"
              class="inline-flex items-center gap-1 h-6 px-2.5 rounded-lg bg-primary-fixed/50 text-on-primary-fixed font-label-sm"
            >
              <span>{{ dev.room_name }}</span>
            </RouterLink>
          </div>
          <div class="pt-2 border-t border-outline-variant/50 flex justify-end gap-2">
            <button
              type="button"
              class="px-3 py-1.5 rounded-lg bg-surface-container-low text-label-md"
              @click="router.push({ path: '/mutasi', query: { deviceId: String(dev.id) } })"
            >
              Mutasi
            </button>
            <button
              type="button"
              class="px-3 py-1.5 rounded-lg bg-surface-container-low text-label-md"
              @click="openEditDevice(dev)"
            >
              Edit
            </button>
          </div>
        </article>
      </section>
    </template>

    <!-- Mobile FAB -->
    <button
      aria-label="Tambah Stok atau Perangkat Baru"
      type="button"
      class="sm:hidden fixed bottom-20 right-4 z-30 w-14 h-14 rounded-full bg-secondary text-on-secondary shadow-lg flex items-center justify-center hover:opacity-95 active:scale-95 transition-all"
      @click="openCreateDevice()"
    >
      <span class="material-symbols-outlined text-[26px]">add</span>
    </button>

    <DeviceModal
      :open="showDeviceModal"
      :rooms="rooms"
      :device="editingDevice"
      :default-category="prefillCategory"
      :default-name="prefillName"
      @close="showDeviceModal = false"
      @saved="loadData"
    />
  </div>
</template>
