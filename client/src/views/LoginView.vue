<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '../composables/useAuth';
import { useToast } from '../composables/useToast';

const router = useRouter();
const { login } = useAuth();
const { showToast } = useToast();

const form = reactive({
  username: '',
  password: ''
});

const showPassword = ref(false);
const loading = ref(false);
const errorMsg = ref('');

async function handleSubmit() {
  errorMsg.value = '';
  loading.value = true;
  try {
    await login(form.username, form.password);
    showToast('Berhasil masuk sebagai Staf IT.', 'success');
    router.replace('/');
  } catch (err) {
    errorMsg.value = err.message || 'Username atau password salah.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen bg-background flex items-center justify-center p-4">
    <div class="w-full max-w-md space-y-6">
      <!-- Brand Header -->
      <div class="text-center space-y-2">
        <div
          class="w-14 h-14 mx-auto rounded-2xl bg-primary-container text-on-primary flex items-center justify-center shadow-md"
        >
          <span class="material-symbols-outlined text-[28px] text-secondary-fixed">router</span>
        </div>
        <h1 class="text-headline-md font-headline-md text-on-surface tracking-tight">
          Samabe IT Asset
        </h1>
        <p class="text-body-md text-on-surface-variant">
          Departemen IT — Samabe Bali Suites &amp; Villas
        </p>
      </div>

      <!-- Login Card -->
      <div
        class="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-7 shadow-sm space-y-5"
      >
        <div>
          <h2 class="text-title-md font-title-md text-on-surface">Masuk ke Sistem</h2>
          <p class="text-body-sm text-on-surface-variant mt-0.5">
            Gunakan akun Staf IT untuk mengelola aset, mutasi, dan laporan.
          </p>
        </div>

        <div
          v-if="errorMsg"
          class="p-3.5 rounded-xl bg-error-container text-on-error-container text-body-sm font-medium flex items-center gap-2"
        >
          <span class="material-symbols-outlined text-[18px] shrink-0">error</span>
          <span>{{ errorMsg }}</span>
        </div>

        <form class="space-y-4" @submit.prevent="handleSubmit">
          <div>
            <label
              for="login-username"
              class="block text-label-md font-label-md text-on-surface-variant mb-1.5"
            >
              Username
            </label>
            <div class="relative">
              <span
                class="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                person
              </span>
              <input
                id="login-username"
                v-model="form.username"
                type="text"
                required
                autofocus
                autocomplete="username"
                placeholder="staf it"
                class="w-full h-11 pl-10 pr-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              />
            </div>
          </div>

          <div>
            <label
              for="login-password"
              class="block text-label-md font-label-md text-on-surface-variant mb-1.5"
            >
              Password / PIN
            </label>
            <div class="relative">
              <span
                class="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                lock
              </span>
              <input
                id="login-password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                required
                autocomplete="current-password"
                placeholder="••••"
                class="w-full h-11 pl-10 pr-10 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              />
              <button
                type="button"
                aria-label="Tampilkan atau sembunyikan password"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-on-surface-variant hover:text-on-surface"
                @click="showPassword = !showPassword"
              >
                <span class="material-symbols-outlined text-[19px]">
                  {{ showPassword ? 'visibility_off' : 'visibility' }}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full h-11 rounded-lg bg-secondary text-on-secondary text-label-lg font-label-lg hover:opacity-95 active:scale-[0.98] disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2 shadow-sm"
          >
            <span class="material-symbols-outlined text-[20px]">login</span>
            <span>{{ loading ? 'Memverifikasi...' : 'Masuk' }}</span>
          </button>
        </form>
      </div>

      <p class="text-center text-body-sm text-on-surface-variant">
        Akses internal Departemen IT • Samabe Bali Suites &amp; Villas
      </p>
    </div>
  </div>
</template>
