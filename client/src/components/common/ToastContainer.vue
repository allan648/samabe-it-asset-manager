<script setup>
import { useToast } from '../../composables/useToast';

const { toasts, dismissToast } = useToast();

function iconFor(type) {
  if (type === 'error') return 'error';
  if (type === 'success') return 'check_circle';
  return 'info';
}

function classesFor(type) {
  if (type === 'error') return 'bg-error text-on-error';
  return 'bg-primary-container text-on-primary';
}
</script>

<template>
  <div
    class="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-md pointer-events-none"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg text-label-md font-label-md"
        :class="classesFor(toast.type)"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <span
            class="material-symbols-outlined text-[20px] shrink-0"
            :class="toast.type === 'error' ? 'text-on-error' : 'text-secondary-fixed'"
          >
            {{ iconFor(toast.type) }}
          </span>
          <span class="break-words">{{ toast.message }}</span>
        </div>
        <button
          type="button"
          class="text-xs opacity-75 hover:opacity-100 shrink-0"
          @click="dismissToast(toast.id)"
        >
          <span class="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
