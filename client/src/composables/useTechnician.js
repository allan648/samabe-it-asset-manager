import { reactive } from 'vue';
import { api } from '../services/api';

const state = reactive({
  activeTechnician: {
    id: 1,
    name: 'Staf IT',
    initials: 'IT',
    role: 'Departemen IT',
    shift: 'Samabe Bali Suites & Villas'
  },
  lynkConnected: true,
  loaded: false
});

export function useTechnician() {
  async function loadTechnicians() {
    try {
      const data = await api.getDashboard();
      if (data.activeTechnician) state.activeTechnician = data.activeTechnician;
      state.lynkConnected = data.lynkCloud?.connected ?? true;
      state.loaded = true;
    } catch {
      // keep default fallback if offline
    }
  }

  return {
    state,
    loadTechnicians
  };
}
