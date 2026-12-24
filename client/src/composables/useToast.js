import { reactive } from 'vue';

const state = reactive({
  toasts: []
});

let counter = 0;

export function useToast() {
  function showToast(message, type = 'info', duration = 3200) {
    const id = ++counter;
    state.toasts.push({ id, message, type });
    setTimeout(() => {
      dismissToast(id);
    }, duration);
  }

  function dismissToast(id) {
    const idx = state.toasts.findIndex((t) => t.id === id);
    if (idx !== -1) state.toasts.splice(idx, 1);
  }

  return {
    toasts: state.toasts,
    showToast,
    dismissToast
  };
}
