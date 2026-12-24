<script setup>
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useTechnician } from '../../composables/useTechnician';
import { useAuth } from '../../composables/useAuth';
import { useToast } from '../../composables/useToast';

const route = useRoute();
const router = useRouter();
const { state: techState, loadTechnicians } = useTechnician();
const { logout } = useAuth();
const { showToast } = useToast();

onMounted(() => {
  if (!techState.loaded) {
    loadTechnicians();
  }
});

const activeNav = computed(() => route.meta?.nav || 'home');

const navItems = [
  { key: 'home', label: 'Beranda', mobileLabel: 'Beranda', to: '/', icon: 'home' },
  { key: 'inventory', label: 'Inventaris (Qty)', mobileLabel: 'Stok', to: '/inventaris', icon: 'inventory_2' },
  { key: 'rooms', label: 'Room & Area', mobileLabel: 'Room', to: '/kamar', icon: 'domain' },
  { key: 'villas', label: 'Peta Villa', mobileLabel: 'Villa', to: '/villa', icon: 'map' },
  { key: 'categories', label: 'Kategori Barang', mobileLabel: 'Kat.', to: '/kategori', icon: 'category' },
  { key: 'mutation', label: 'Mutasi', mobileLabel: 'Mutasi', to: '/mutasi', icon: 'swap_horiz' }
];

function handleLogout() {
  logout();
  showToast('Anda telah keluar dari sistem.', 'info');
  router.replace('/login');
}
</script>

<template>
  <div class="min-h-screen bg-background text-on-background">
    <!-- Desktop Persistent Left Sidebar (>= lg) -->
    <aside
      class="hidden lg:flex fixed left-0 top-0 h-screen w-64 flex-col justify-between p-4 z-40 bg-surface-container-lowest border-r border-outline-variant shadow-sm"
    >
      <div class="space-y-6">
        <!-- Brand Header -->
        <RouterLink to="/" class="flex items-center gap-3 px-2 pt-2 group">
          <div
            class="w-9 h-9 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0 shadow-sm"
          >
            <span class="material-symbols-outlined text-[20px] text-secondary-fixed">router</span>
          </div>
          <div class="min-w-0">
            <h1 class="text-headline-sm font-headline-sm text-on-surface tracking-tight truncate">
              Samabe IT Asset
            </h1>
            <p class="text-label-md font-label-md text-on-surface-variant truncate">Departemen IT</p>
          </div>
        </RouterLink>

        <!-- Primary Navigation Links -->
        <nav aria-label="Navigasi Utama" class="space-y-1">
          <RouterLink
            v-for="item in navItems"
            :key="item.key"
            :to="item.to"
            class="flex items-center gap-3 px-3 py-2.5 transition-all duration-200 active:scale-[0.98]"
            :class="
              activeNav === item.key
                ? 'rounded-r-lg text-secondary font-semibold border-l-2 border-secondary bg-surface-container-low'
                : 'rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
            "
          >
            <span
              class="material-symbols-outlined text-[20px]"
              :class="{ 'material-symbols-filled': activeNav === item.key }"
            >
              {{ item.icon }}
            </span>
            <span class="text-label-lg font-label-lg">{{ item.label }}</span>
          </RouterLink>
        </nav>
      </div>

      <!-- Sidebar Footer / Staff Profile + Logout -->
      <div class="pt-4 border-t border-outline-variant/60 space-y-2">
        <div class="flex items-center gap-3 px-2 py-2 rounded-lg bg-surface-container-low">
          <div
            class="w-9 h-9 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-label-md text-label-md shrink-0"
          >
            {{ techState.activeTechnician.initials }}
          </div>
          <div class="min-w-0">
            <p class="text-label-lg font-label-lg text-on-surface truncate">
              {{ techState.activeTechnician.name }}
            </p>
            <p class="text-body-sm font-body-sm text-on-surface-variant truncate">
              {{ techState.activeTechnician.role }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="w-full h-9 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-error-container/40 hover:text-error hover:border-error/40 text-label-md font-label-md text-on-surface-variant inline-flex items-center justify-center gap-1.5 transition-colors"
          @click="handleLogout"
        >
          <span class="material-symbols-outlined text-[17px]">logout</span>
          <span>Keluar</span>
        </button>
      </div>
    </aside>

    <!-- Main Wrapper -->
    <div class="lg:pl-64 min-h-screen flex flex-col pb-20 lg:pb-0">
      <!-- Sticky TopNavBar -->
      <header
        class="sticky top-0 z-30 flex justify-between items-center w-full h-14 px-4 lg:px-8 bg-surface-container-lowest border-b border-outline-variant shadow-sm"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="material-symbols-outlined text-secondary shrink-0 text-[22px] lg:hidden">
            apartment
          </span>
          <span class="text-title-md font-title-md text-on-surface font-bold tracking-tight truncate">
            Departemen IT — Samabe Bali Suites &amp; Villas
          </span>
        </div>

        <div class="flex items-center gap-3 shrink-0 ml-2">
          <div
            class="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container/60 text-on-secondary-container text-label-sm font-label-sm"
          >
            <span class="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
            <span>LYNK Cloud: {{ techState.lynkConnected ? 'Terhubung' : 'Terputus' }}</span>
          </div>

          <div
            class="inline-flex items-center gap-2 px-2.5 lg:px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface text-label-sm lg:text-label-md font-label-md border border-outline-variant/60"
          >
            <span class="w-2 h-2 rounded-full bg-secondary"></span>
            <span>{{ techState.activeTechnician.name }}</span>
          </div>

          <button
            type="button"
            title="Keluar"
            class="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container/50 hover:text-error transition-colors"
            @click="handleLogout"
          >
            <span class="material-symbols-outlined text-[20px]">logout</span>
          </button>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-1 px-4 py-4 lg:p-8 max-w-[1280px] w-full mx-auto">
        <slot />
      </main>
    </div>

    <!-- Mobile BottomNavBar (< lg) -->
    <nav
      aria-label="Navigasi Utama"
      class="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 grid grid-cols-6 items-center px-0.5 pb-safe bg-surface-container-lowest border-t border-outline-variant shadow-md"
    >
      <RouterLink
        v-for="item in navItems"
        :key="item.key"
        :to="item.to"
        class="flex flex-col items-center justify-center rounded-xl px-1.5 py-1.5 transition-all duration-150 active:scale-95"
        :class="
          activeNav === item.key
            ? 'bg-secondary-container text-on-secondary-container'
            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
        "
      >
        <span
          class="material-symbols-outlined text-[21px]"
          :class="{ 'material-symbols-filled': activeNav === item.key }"
        >
          {{ item.icon }}
        </span>
        <span class="font-label-sm text-[10px] leading-tight mt-0.5 truncate max-w-full">
          {{ item.mobileLabel }}
        </span>
      </RouterLink>
    </nav>
  </div>
</template>
