<script setup>
import { computed } from 'vue';

const props = defineProps({
  status: {
    type: String,
    required: true
  },
  dot: {
    type: Boolean,
    default: false
  }
});

const STYLE_MAP = {
  // Device conditions
  Normal: {
    wrapper: 'bg-secondary-container/60 text-on-secondary-fixed-variant',
    dot: 'bg-secondary'
  },
  'Dalam Perbaikan': {
    wrapper: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
    dot: 'bg-on-tertiary-fixed-variant'
  },
  Rusak: {
    wrapper: 'bg-error-container text-on-error-container',
    dot: 'bg-error'
  },
  'Rusak Total': {
    wrapper: 'bg-error-container text-on-error-container',
    dot: 'bg-error'
  },
  'Perlu Perbaikan': {
    wrapper: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
    dot: 'bg-on-tertiary-fixed-variant'
  },
  // Room statuses
  Vacant: {
    wrapper: 'bg-secondary-container/50 text-on-secondary-container',
    dot: 'bg-secondary'
  },
  Occupied: {
    wrapper: 'bg-primary-fixed text-on-primary-fixed-variant',
    dot: 'bg-on-primary-fixed-variant'
  },
  Storage: {
    wrapper: 'bg-secondary-container/40 text-on-secondary-container',
    dot: 'bg-secondary'
  },
  Outdoor: {
    wrapper: 'bg-primary-fixed text-on-primary-fixed',
    dot: 'bg-secondary'
  },
  // Damage report statuses
  'Siap Lapor Owner': {
    wrapper: 'bg-error-container text-on-error-container',
    dot: 'bg-error'
  },
  'Sudah Dilaporkan': {
    wrapper: 'bg-primary-fixed text-on-primary-fixed-variant',
    dot: 'bg-on-primary-fixed-variant'
  },
  Selesai: {
    wrapper: 'bg-secondary-container/60 text-on-secondary-fixed-variant',
    dot: 'bg-secondary'
  },
  // KPI badges
  Aktif: {
    wrapper: 'bg-secondary-fixed/50 text-on-secondary-fixed-variant',
    dot: 'bg-secondary'
  },
  Proses: {
    wrapper: 'bg-primary-fixed text-on-primary-fixed-variant',
    dot: 'bg-on-primary-fixed-variant'
  },
  Kritis: {
    wrapper: 'bg-error-container text-on-error-container',
    dot: 'bg-error'
  },
  Peringatan: {
    wrapper: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
    dot: 'bg-on-tertiary-fixed-variant'
  }
};

const style = computed(() => {
  return (
    STYLE_MAP[props.status] || {
      wrapper: 'bg-surface-container-low text-on-surface-variant',
      dot: 'bg-outline'
    }
  );
});
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-label-sm font-label-sm shrink-0 whitespace-nowrap"
    :class="style.wrapper"
  >
    <span v-if="dot" class="w-1.5 h-1.5 rounded-full shrink-0" :class="style.dot"></span>
    <span>{{ status }}</span>
  </span>
</template>
