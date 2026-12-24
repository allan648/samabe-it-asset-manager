<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { useDeviceHover } from '../../composables/useDeviceHover';
import { formatRelativeTime, formatTimeWita } from '../../utils/formatters';
import StatusBadge from './StatusBadge.vue';

const { state, hideNow } = useDeviceHover();

const CARD_WIDTH = 336;
const CARD_EST_HEIGHT = 290;
const OFFSET = 18;
const MARGIN = 12;

const positionStyle = computed(() => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;

  let left = state.x + OFFSET;
  if (left + CARD_WIDTH > vw - MARGIN) {
    left = Math.max(MARGIN, state.x - CARD_WIDTH - OFFSET);
  }

  let top = state.y + OFFSET;
  if (top + CARD_EST_HEIGHT > vh - MARGIN) {
    top = Math.max(MARGIN, state.y - CARD_EST_HEIGHT - OFFSET);
  }

  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${CARD_WIDTH}px`
  };
});

function handleWindowScroll() {
  if (state.visible) hideNow();
}

onMounted(() => {
  window.addEventListener('scroll', handleWindowScroll, true);
  window.addEventListener('resize', handleWindowScroll);
  window.addEventListener('blur', handleWindowScroll);
  window.addEventListener('click', handleWindowScroll);
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleWindowScroll, true);
  window.removeEventListener('resize', handleWindowScroll);
  window.removeEventListener('blur', handleWindowScroll);
  window.removeEventListener('click', handleWindowScroll);
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="state.visible && state.device"
        :style="positionStyle"
        role="tooltip"
        class="hidden md:block fixed z-[70] pointer-events-none rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-2xl overflow-hidden"
      >
        <!-- Header -->
        <div
          class="px-4 py-3 border-b border-outline-variant/70 bg-surface-container-low/70 flex items-start justify-between gap-2.5"
        >
          <div class="flex items-start gap-2.5 min-w-0">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-outline-variant/60 bg-surface-container-lowest"
              :class="
                state.device.condition === 'Rusak'
                  ? 'text-error'
                  : state.device.condition === 'Dalam Perbaikan'
                    ? 'text-on-tertiary-fixed-variant'
                    : 'text-secondary'
              "
            >
              <span class="material-symbols-outlined text-[21px]">
                {{ state.device.icon || 'devices' }}
              </span>
            </div>
            <div class="min-w-0">
              <div class="text-label-lg font-bold text-on-surface leading-snug break-words">
                {{ state.device.name }}
              </div>
              <div class="text-[11px] text-on-surface-variant mt-0.5">
                {{ state.device.category }}
                <span v-if="state.device.sub_category">• {{ state.device.sub_category }}</span>
              </div>
            </div>
          </div>
          <StatusBadge :status="state.device.condition" dot />
        </div>

        <!-- Detail Body -->
        <div class="p-4 space-y-2.5 text-body-sm">
          <div class="grid grid-cols-[110px_1fr] gap-y-2 gap-x-2 items-start">
            <span class="text-on-surface-variant text-[12px]">ID Aset</span>
            <span class="font-mono-tabular font-semibold text-on-surface text-[12px]">
              #{{ state.device.id }}
            </span>

            <span class="text-on-surface-variant text-[12px]">Serial Number</span>
            <span
              class="font-mono-tabular text-[12px] px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant/60 text-on-surface inline-block w-fit"
            >
              {{ state.device.sn || 'Tanpa SN' }}
            </span>

            <span class="text-on-surface-variant text-[12px]">Lokasi Barang</span>
            <div class="text-[12px] text-on-surface">
              <div class="font-semibold">{{ state.device.room_name || '—' }}</div>
              <div v-if="state.device.room_area || state.device.room_floor" class="text-[11px] text-on-surface-variant">
                {{ state.device.room_area }}
                <span v-if="state.device.room_floor">• {{ state.device.room_floor }}</span>
              </div>
            </div>

            <template v-if="state.device.room_status">
              <span class="text-on-surface-variant text-[12px]">Status Lokasi</span>
              <div>
                <StatusBadge :status="state.device.room_status" />
              </div>
            </template>

            <template v-if="state.device.lynk_capable">
              <span class="text-on-surface-variant text-[12px]">LYNK Cloud</span>
              <span
                class="inline-flex items-center gap-1 text-[12px] font-semibold"
                :class="state.device.lynk_status === 'Synced' ? 'text-secondary' : 'text-error'"
              >
                <span class="material-symbols-outlined text-[15px]">
                  {{ state.device.lynk_status === 'Synced' ? 'cloud_done' : 'cloud_off' }}
                </span>
                <span>{{ state.device.lynk_status }}</span>
              </span>
            </template>

            <span class="text-on-surface-variant text-[12px]">Catatan</span>
            <span class="text-[12px] text-on-surface break-words leading-relaxed">
              {{ state.device.notes || 'Tidak ada catatan khusus.' }}
            </span>
          </div>

          <!-- Timestamps Footer -->
          <div
            class="pt-2.5 mt-2 border-t border-outline-variant/60 flex items-center justify-between gap-2 text-[11px] text-on-surface-variant"
          >
            <span class="inline-flex items-center gap-1 truncate">
              <span class="material-symbols-outlined text-[13px] text-secondary">update</span>
              <span>{{ formatTimeWita(state.device.updated_at) }}</span>
            </span>
            <span class="shrink-0 font-medium">
              {{ formatRelativeTime(state.device.updated_at) }}
            </span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
