import { computed, reactive } from 'vue';
import { api } from '../services/api';
import { DEVICE_CATEGORIES } from '../utils/formatters';

const state = reactive({
  categories: [],
  loaded: false,
  loading: false
});

export function useCategories() {
  async function loadCategories(force = false) {
    if (state.loading || (state.loaded && !force)) return state.categories;
    state.loading = true;
    try {
      const res = await api.getCategories();
      state.categories = res.categories || [];
      state.loaded = true;
    } catch {
      // keep existing fallback if offline
    } finally {
      state.loading = false;
    }
    return state.categories;
  }

  const categoryNames = computed(() => {
    if (state.categories.length > 0) {
      return state.categories.map((c) => c.name);
    }
    return DEVICE_CATEGORIES;
  });

  return {
    state,
    categoryNames,
    loadCategories
  };
}
