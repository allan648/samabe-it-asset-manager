<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../services/api';
import { formatRelativeTime } from '../utils/formatters';
import { useToast } from '../composables/useToast';
import StatusBadge from '../components/common/StatusBadge.vue';
import DeviceModal from '../components/modals/DeviceModal.vue';

const router = useRouter();
const { showToast } = useToast();

const loading = ref(true);
const syncing = ref(false);
const dashboard = ref({
  kpis: { totalAssets: 0, inRepair: 0, damagedOwnerReport: 0, lowStock: 0 },
  lowStockItems: [],
  areaStats: [],
  recentMutations: [],
  syncedAt: ''
});

const rooms = ref([]);
const showAddModal = ref(false);
const showQuickSheet = ref(false);

async function loadDashboard(showFeedback = false) {
  if (showFeedback) syncing.value = true;
  try {
    const [dashData, roomsData] = await Promise.all([api.getDashboard(), api.getRooms()]);
    dashboard.value = dashData;
    rooms.value = roomsData.rooms || [];
    if (showFeedback) {
      showToast('Data operasional & status LYNK Cloud disinkronkan.', 'success');
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loading.value = false;
    syncing.value = false;
  }
}

onMounted(() => {
  loadDashboard(false);
});

function areaStatusBadge(area) {
  if (area.damagedDevices > 0) {
    return { label: `${area.damagedDevices} Kritis`, status: 'Kritis' };
  }
  if (area.repairDevices > 0) {
    return { label: `${area.repairDevices} Perbaikan`, status: 'Peringatan' };
  }
  return { label: 'Normal', status: 'Aktif' };
}
</script>

<template>
  <div class="space-y-6">
    <!-- Page Heading -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h2 class="text-headline-md font-headline-md text-on-surface">Beranda Operasional</h2>
        <p class="text-body-md font-body-md text-on-surface-variant mt-0.5">
          Ringkasan status perangkat IT dan mutasi antar-kamar hari ini.
        </p>
      </div>
      <button
        type="button"
        class="self-start sm:self-auto text-body-sm font-body-sm text-on-surface-variant hover:text-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/60 transition-colors"
        :disabled="syncing"
        @click="loadDashboard(true)"
      >
        <span class="material-symbols-outlined text-[16px]" :class="{ 'animate-spin': syncing }">
          sync
        </span>
        <span>Sinkronisasi terakhir: {{ formatRelativeTime(dashboard.syncedAt) }}</span>
      </button>
    </div>

    <!-- KPI Summary Grid (2x2 on mobile, 4-col on desktop) -->
    <section aria-label="Ringkasan KPI Aset" class="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
      <!-- KPI 1: Total Aset -->
      <RouterLink
        to="/inventaris"
        class="bg-surface-container-lowest border border-outline-variant/70 hover:border-secondary/50 rounded-xl p-4 shadow-sm flex flex-col justify-between gap-3 transition-all"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-label-md font-label-md text-on-surface-variant">Total Aset</span>
          <StatusBadge status="Aktif" />
        </div>
        <div class="flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-on-surface tabular-nums">
            {{ loading ? '—' : dashboard.kpis.totalAssets }}
          </span>
          <span class="material-symbols-outlined text-secondary text-[22px]">devices</span>
        </div>
      </RouterLink>

      <!-- KPI 2: Perbaikan -->
      <RouterLink
        :to="{ path: '/inventaris', query: { condition: 'Dalam Perbaikan' } }"
        class="bg-surface-container-lowest border border-outline-variant/70 hover:border-secondary/50 rounded-xl p-4 shadow-sm flex flex-col justify-between gap-3 transition-all"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-label-md font-label-md text-on-surface-variant">Perbaikan</span>
          <StatusBadge status="Proses" />
        </div>
        <div class="flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-on-surface tabular-nums">
            {{ loading ? '—' : dashboard.kpis.inRepair }}
          </span>
          <span class="material-symbols-outlined text-on-primary-fixed-variant text-[22px]">build</span>
        </div>
      </RouterLink>

      <!-- KPI 3: Perangkat Rusak -->
      <RouterLink
        :to="{ path: '/inventaris', query: { condition: 'Rusak' } }"
        class="bg-surface-container-lowest border border-outline-variant/70 hover:border-error/40 rounded-xl p-4 shadow-sm flex flex-col justify-between gap-3 transition-all"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-label-md font-label-md text-on-surface-variant">Perangkat Rusak</span>
          <StatusBadge status="Kritis" />
        </div>
        <div class="flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-error tabular-nums">
            {{ loading ? '—' : dashboard.kpis.damagedOwnerReport }}
          </span>
          <span class="material-symbols-outlined text-error text-[22px]">report_problem</span>
        </div>
      </RouterLink>

      <!-- KPI 4: Stok Menipis -->
      <RouterLink
        :to="{ path: '/kamar', query: { area: 'Storage / Gudang' } }"
        class="bg-surface-container-lowest border border-outline-variant/70 hover:border-secondary/50 rounded-xl p-4 shadow-sm flex flex-col justify-between gap-3 transition-all"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-label-md font-label-md text-on-surface-variant">Stok Menipis</span>
          <StatusBadge status="Peringatan" />
        </div>
        <div class="flex items-baseline justify-between">
          <span class="text-headline-lg font-headline-lg text-on-surface tabular-nums">
            {{ loading ? '—' : dashboard.kpis.lowStock }}
          </span>
          <span class="material-symbols-outlined text-on-tertiary-fixed-variant text-[22px]">
            inventory
          </span>
        </div>
      </RouterLink>
    </section>

    <!-- 2-Column Main Layout -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <!-- Left / Main Column (2/3 width) -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Prominent Hospitality Teal CTA Banner -->
        <div
          class="bg-secondary text-on-secondary rounded-xl p-4 lg:p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div class="space-y-1">
            <h3 class="text-headline-sm font-headline-sm text-on-secondary">
              Mutasi Cepat Perangkat
            </h3>
            <p class="text-body-md font-body-md text-secondary-fixed">
              Catat pemindahan atau penukaran unit antar-suite, villa, dan gudang IT secara real-time.
            </p>
          </div>
          <RouterLink
            to="/mutasi"
            class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 h-11 rounded-lg bg-surface-container-lowest text-secondary font-label-lg text-label-lg shadow-sm hover:bg-surface-container-low transition-all duration-200 active:scale-[0.98] shrink-0"
          >
            <span class="material-symbols-outlined text-[20px]">swap_horiz</span>
            <span>Tukar / Pindah Perangkat Antar-Kamar</span>
          </RouterLink>
        </div>

        <!-- Riwayat Mutasi Terbaru -->
        <section
          aria-label="Riwayat Mutasi Terbaru"
          class="bg-surface-container-lowest border border-outline-variant/70 rounded-xl shadow-sm overflow-hidden"
        >
          <div class="px-5 py-4 border-b border-outline-variant/60 flex items-center justify-between">
            <h3 class="text-title-md font-title-md text-on-surface">Riwayat Mutasi Terbaru</h3>
            <RouterLink
              to="/mutasi#riwayat"
              class="text-label-lg font-label-lg text-secondary hover:text-on-secondary-container inline-flex items-center gap-1 transition-colors"
            >
              <span>Lihat Semua</span>
              <span class="material-symbols-outlined text-[18px]">chevron_right</span>
            </RouterLink>
          </div>

          <div v-if="dashboard.recentMutations.length === 0 && !loading" class="p-6 text-center text-on-surface-variant">
            Belum ada riwayat mutasi perangkat.
          </div>

          <div class="divide-y divide-outline-variant/60">
            <div
              v-for="mut in dashboard.recentMutations"
              :key="mut.id"
              class="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-container-low/60 transition-colors"
            >
              <div class="flex items-start gap-3">
                <div
                  class="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-secondary shrink-0"
                >
                  <span class="material-symbols-outlined text-[20px]">{{ mut.device_icon }}</span>
                </div>
                <div>
                  <span class="text-title-md font-title-md text-on-surface block">
                    {{ mut.device_name }}
                  </span>
                  <p class="text-body-sm font-mono-tabular text-on-surface-variant">
                    {{ mut.device_sn ? `SN: ${mut.device_sn}` : 'Tanpa SN' }}
                  </p>
                </div>
              </div>

              <div class="flex items-center justify-between sm:justify-end gap-4 pl-12 sm:pl-0">
                <div
                  class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/60 font-mono-tabular text-body-sm text-on-surface"
                >
                  <span>{{ mut.from_room_name }}</span>
                  <span class="material-symbols-outlined text-[16px] text-secondary">arrow_forward</span>
                  <span class="text-secondary font-medium">{{ mut.to_room_name }}</span>
                </div>
                <span class="text-body-sm font-body-sm text-on-surface-variant whitespace-nowrap">
                  {{ formatRelativeTime(mut.created_at) }}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Right Column (1/3 width): Quick Building Status Summary -->
      <aside class="lg:col-span-1 space-y-4">
        <div
          class="bg-surface-container-lowest border border-outline-variant/70 rounded-xl shadow-sm overflow-hidden"
        >
          <div class="px-5 py-4 border-b border-outline-variant/60 flex items-center justify-between">
            <h3 class="text-title-md font-title-md text-on-surface">Status Area &amp; Gedung</h3>
            <span class="material-symbols-outlined text-on-surface-variant text-[20px]">apartment</span>
          </div>

          <div class="p-4 space-y-3">
            <div
              v-if="dashboard.areaStats.length === 0 && !loading"
              class="py-6 text-center space-y-2"
            >
              <p class="text-body-sm text-on-surface-variant">
                Belum ada area kamar atau gudang terdaftar.
              </p>
              <RouterLink
                to="/kamar"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-label-sm font-label-sm"
              >
                <span class="material-symbols-outlined text-[16px]">add</span>
                <span>Tambah Kamar / Storage</span>
              </RouterLink>
            </div>

            <RouterLink
              v-for="area in dashboard.areaStats"
              :key="area.area"
              :to="{ path: '/inventaris', query: { area: area.area } }"
              class="block p-3.5 rounded-lg bg-surface-container-low hover:bg-surface-container border border-outline-variant/50 space-y-2 transition-colors"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-label-lg font-label-lg text-on-surface">{{ area.area }}</span>
                <span
                  class="inline-flex items-center h-6 px-2.5 rounded-full text-label-sm font-label-sm"
                  :class="
                    areaStatusBadge(area).status === 'Kritis'
                      ? 'bg-error-container text-on-error-container'
                      : areaStatusBadge(area).status === 'Peringatan'
                        ? 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
                        : 'bg-secondary-fixed/50 text-on-secondary-fixed-variant'
                  "
                >
                  {{ areaStatusBadge(area).label }}
                </span>
              </div>
              <div
                class="flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant"
              >
                <span>{{ area.totalDevices }} Perangkat Terdaftar</span>
                <span class="font-mono-tabular">{{ area.onlinePercent }}% Normal</span>
              </div>
            </RouterLink>
          </div>
        </div>

        <!-- Low Stock Breakdown Card -->
        <div
          v-if="dashboard.lowStockItems.length > 0"
          class="bg-surface-container-lowest border border-outline-variant/70 rounded-xl shadow-sm p-4 space-y-2.5"
        >
          <div class="flex items-center justify-between">
            <h4 class="text-label-lg font-label-lg text-on-surface">Peringatan Stok Gudang</h4>
            <span class="material-symbols-outlined text-[18px] text-on-tertiary-fixed-variant">
              warning
            </span>
          </div>
          <div class="space-y-1.5">
            <div
              v-for="item in dashboard.lowStockItems"
              :key="item.category"
              class="flex items-center justify-between text-body-sm px-2.5 py-1.5 rounded-lg bg-tertiary-fixed/40 text-on-tertiary-fixed-variant"
            >
              <span class="font-medium">{{ item.category }}</span>
              <span class="font-mono-tabular">Sisa {{ item.available }} unit</span>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- Mobile FAB -->
    <button
      aria-label="Tambah Aset atau Mutasi"
      type="button"
      class="lg:hidden fixed bottom-20 right-4 z-30 w-14 h-14 rounded-full bg-secondary text-on-secondary shadow-lg flex items-center justify-center hover:opacity-95 active:scale-95 transition-all"
      @click="showQuickSheet = !showQuickSheet"
    >
      <span class="material-symbols-outlined text-[28px]">{{ showQuickSheet ? 'close' : 'add' }}</span>
    </button>

    <!-- Mobile Quick Action Sheet -->
    <div
      v-if="showQuickSheet"
      class="lg:hidden fixed bottom-36 right-4 z-30 flex flex-col gap-2 items-end"
    >
      <button
        type="button"
        class="px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-lg text-label-md font-label-md text-on-surface flex items-center gap-2"
        @click="
          showQuickSheet = false;
          router.push('/mutasi');
        "
      >
        <span class="material-symbols-outlined text-[18px] text-secondary">swap_horiz</span>
        <span>Mutasi Perangkat</span>
      </button>
      <button
        type="button"
        class="px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-lg text-label-md font-label-md text-on-surface flex items-center gap-2"
        @click="
          showQuickSheet = false;
          showAddModal = true;
        "
      >
        <span class="material-symbols-outlined text-[18px] text-secondary">add_box</span>
        <span>Tambah Perangkat Baru</span>
      </button>
    </div>

    <DeviceModal
      :open="showAddModal"
      :rooms="rooms"
      @close="showAddModal = false"
      @saved="loadDashboard(false)"
    />
  </div>
</template>
