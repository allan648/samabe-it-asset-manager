import { computed, reactive } from 'vue';
import { api } from '../services/api';

const TOKEN_KEY = 'samabe_auth_token';
const USER_KEY = 'samabe_auth_user';

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const state = reactive({
  token: localStorage.getItem(TOKEN_KEY) || '',
  user: readStoredUser() || {
    username: 'staf it',
    name: 'Staf IT',
    initials: 'IT',
    role: 'Departemen IT',
    shift: 'Samabe Bali Suites & Villas'
  }
});

export function useAuth() {
  const isAuthenticated = computed(() => Boolean(state.token));

  async function login(username, password) {
    const res = await api.login({ username, password });
    state.token = res.token;
    state.user = res.user;
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    return res.user;
  }

  function logout() {
    state.token = '';
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  return {
    state,
    isAuthenticated,
    login,
    logout
  };
}
