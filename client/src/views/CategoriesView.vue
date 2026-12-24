<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { api } from '../services/api';
import { useCategories } from '../composables/useCategories';
import { useToast } from '../composables/useToast';

const { state: catState, loadCategories } = useCategories();
const { showToast } = useToast();

const searchQuery = ref('');
const showModal = ref(false);
const editingCategory = ref(null);
const saving = ref(false);
const confirmDeleteId = ref(null);

const form = reactive({
  name: '',
  sub_category: '',
  icon: 'devices',
  description: ''
});

const iconOptions = [
  { icon: 'tv', label: 'TV / Layar' },
  { icon: 'videocam', label: 'CCTV' },
  { icon: 'wifi', label: 'Wi-Fi AP' },
  { icon: 'router', label: 'Router / Switch' },
  { icon: 'door_front', label: 'Smart Door' },
  { icon: 'call', label: 'Telepon' },
  { icon: 'speaker', label: 'Audio' },
  { icon: 'cast', label: 'Media Player' },
  { icon: 'dns', label: 'Server / Rack' },
  { icon: 'battery_charging_full', label: 'UPS / Power' },
  { icon: 'cable', label: 'Kabel / Aksesoris' },
  { icon: 'print', label: 'Printer / POS' },
  { icon: 'desktop_windows', label: 'PC / Monitor' },
  { icon: 'devices', label: 'Umum' }
];

onMounted(() => {
  loadCategories(true);
});

const filteredCategories = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const list = catState.categories || [];
  if (!q) return list;
  return list.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.sub_category || '').toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q)
  );
});

const totalLinkedDevices = computed(() =>
  (catState.categories || []).reduce((acc, c) => acc + (Number(c.device_count) || 0), 0)
);

function openCreate() {
  editingCategory.value = null;
  form.name = '';
  form.sub_category = '';
  form.icon = 'devices';
  form.description = '';
  showModal.value = true;
}

function openEdit(cat) {
  editingCategory.value = cat;
  form.name = cat.name;
  form.sub_category = cat.sub_category || '';
  form.icon = cat.icon || 'devices';
  form.description = cat.description || '';
  showModal.value = true;
}

async function handleSubmit() {
  saving.value = true;
  try {
    const payload = {
      name: form.name,
      sub_category: form.sub_category || 'Perangkat IT',
      icon: form.icon,
      description: form.description
    };

    if (editingCategory.value) {
      const res = await api.updateCategory(editingCategory.value.id, payload);
      showToast(`Kategori "${res.category.name}" berhasil diperbarui.`, 'success');
    } else {
      const res = await api.createCategory(payload);
      showToast(`Kategori "${res.category.name}" berhasil ditambahkan.`, 'success');
    }

    showModal.value = false;
    await loadCategories(true);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    saving.value = false;
  }
}

async function handleDelete(id) {
  try {
    await api.deleteCategory(id);
    confirmDeleteId.value = null;
    showToast('Kategori berhasil dihapus.', 'success');
    await loadCategories(true);
  } catch (err) {
    confirmDeleteId.value = null;
    showToast(err.message, 'error');
  }
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <!-- Page Header -->
    <section class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h2 class="text-headline-lg font-headline-lg text-on-surface">Kategori Barang</h2>
        <p class="text-body-md font-body-md text-on-surface-variant mt-1">
          Kelola daftar kategori perangkat IT, ikon, dan kelompok aset untuk Inventaris &amp; Kamar.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <span
          class="px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-sm text-on-surface-variant"
        >
          Total: <strong class="text-on-surface">{{ catState.categories.length }} Kategori</strong>
          • <strong class="text-secondary">{{ totalLinkedDevices }} Unit</strong>
        </span>

        <button
          type="button"
          class="h-11 px-4 rounded-lg bg-secondary text-on-secondary text-label-lg font-label-lg inline-flex items-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all shadow-sm"
          @click="openCreate"
        >
          <span class="material-symbols-outlined text-[20px]">add</span>
          <span>Tambah Kategori</span>
        </button>
      </div>
    </section>

    <!-- Search Bar -->
    <section class="bg-surface-container-lowest border border-outline-variant rounded-xl p-3.5 shadow-sm">
      <div class="relative max-w-md">
        <span
          class="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        >
          search
        </span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari nama kategori, kelompok, atau deskripsi..."
          class="w-full h-11 pl-10 pr-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20"
        />
      </div>
    </section>

    <!-- Category Grid -->
    <section class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <article
        v-for="cat in filteredCategories"
        :key="cat.id"
        class="bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-secondary/40 transition-colors"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-start gap-3.5 min-w-0">
            <div
              class="w-11 h-11 rounded-xl bg-secondary-container/50 text-on-secondary-container flex items-center justify-center shrink-0"
            >
              <span class="material-symbols-outlined text-[24px]">{{ cat.icon || 'devices' }}</span>
            </div>
            <div class="min-w-0">
              <h3 class="text-title-md font-title-md text-on-surface truncate">{{ cat.name }}</h3>
              <p class="text-label-sm font-label-sm text-secondary mt-0.5">
                {{ cat.sub_category || 'Perangkat IT' }}
              </p>
              <p class="text-body-sm text-on-surface-variant mt-1.5 line-clamp-2">
                {{ cat.description || 'Belum ada keterangan kategori.' }}
              </p>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-outline-variant/60 flex items-center justify-between gap-2">
          <RouterLink
            :to="{ path: '/inventaris', query: { category: cat.name } }"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container-low hover:bg-secondary-container/40 text-label-sm font-label-sm text-on-surface transition-colors"
          >
            <span class="material-symbols-outlined text-[15px] text-secondary">inventory_2</span>
            <span>{{ cat.device_count }} Unit</span>
          </RouterLink>

          <div v-if="confirmDeleteId === cat.id" class="inline-flex items-center gap-1.5">
            <button
              type="button"
              class="px-2.5 py-1 rounded-lg bg-error text-on-error text-label-sm font-label-sm"
              @click="handleDelete(cat.id)"
            >
              Ya, Hapus
            </button>
            <button
              type="button"
              class="px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface text-label-sm"
              @click="confirmDeleteId = null"
            >
              Batal
            </button>
          </div>

          <div v-else class="inline-flex items-center gap-1">
            <button
              type="button"
              class="px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-label-sm text-on-surface hover:bg-surface-container-low inline-flex items-center gap-1"
              @click="openEdit(cat)"
            >
              <span class="material-symbols-outlined text-[15px]">edit</span>
              <span>Edit</span>
            </button>
            <button
              type="button"
              title="Hapus Kategori"
              class="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container/50 hover:text-error"
              @click="confirmDeleteId = cat.id"
            >
              <span class="material-symbols-outlined text-[18px]">delete</span>
            </button>
          </div>
        </div>
      </article>
    </section>

    <!-- Empty State -->
    <section
      v-if="filteredCategories.length === 0 && !catState.loading"
      class="bg-surface-container-lowest border border-outline-variant rounded-xl py-12 px-6 text-center space-y-3"
    >
      <span class="material-symbols-outlined text-[38px] text-on-surface-variant">category</span>
      <div>
        <p class="text-title-md text-on-surface">Kategori tidak ditemukan</p>
        <p class="text-body-sm text-on-surface-variant mt-1">
          Tambahkan kategori baru untuk mengelompokkan barang IT Anda.
        </p>
      </div>
      <button
        type="button"
        class="h-10 px-4 rounded-lg bg-secondary text-on-secondary text-label-md inline-flex items-center gap-1.5"
        @click="openCreate"
      >
        <span class="material-symbols-outlined text-[18px]">add</span>
        <span>Tambah Kategori</span>
      </button>
    </section>

    <!-- Modal Tambah / Edit Kategori -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary-container/50 backdrop-blur-sm"
      @click.self="showModal = false"
    >
      <div
        class="w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div class="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
          <div>
            <h3 class="text-headline-sm font-headline-sm text-on-surface">
              {{ editingCategory ? 'Edit Kategori Barang' : 'Tambah Kategori Baru' }}
            </h3>
            <p class="text-body-sm text-on-surface-variant">
              Kategori akan muncul pada pilihan tambah perangkat &amp; filter inventaris.
            </p>
          </div>
          <button
            type="button"
            class="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
            @click="showModal = false"
          >
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <form class="p-5 space-y-4 overflow-y-auto" @submit.prevent="handleSubmit">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                Nama Kategori
              </label>
              <input
                v-model="form.name"
                type="text"
                required
                placeholder="cth: UPS / Backup Power"
                class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              />
            </div>

            <div>
              <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
                Kelompok / Sub-Kategori
              </label>
              <input
                v-model="form.sub_category"
                type="text"
                placeholder="cth: Infrastruktur Daya"
                class="w-full h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
              />
            </div>
          </div>

          <div>
            <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
              Pilih Ikon Kategori
            </label>
            <div class="grid grid-cols-4 sm:grid-cols-7 gap-2">
              <button
                v-for="opt in iconOptions"
                :key="opt.icon"
                type="button"
                :title="opt.label"
                class="p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all"
                :class="
                  form.icon === opt.icon
                    ? 'border-secondary bg-secondary-container/50 text-on-secondary-container'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
                "
                @click="form.icon = opt.icon"
              >
                <span class="material-symbols-outlined text-[20px]">{{ opt.icon }}</span>
                <span class="text-[10px] leading-tight truncate w-full text-center">{{ opt.label.split(' ')[0] }}</span>
              </button>
            </div>
          </div>

          <div>
            <label class="block text-label-md font-label-md text-on-surface-variant mb-1.5">
              Keterangan Singkat (Opsional)
            </label>
            <textarea
              v-model="form.description"
              rows="2"
              placeholder="cth: Perangkat cadangan daya listrik untuk rak jaringan dan CCTV..."
              class="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            ></textarea>
          </div>

          <div class="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              class="h-11 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-label-lg text-on-surface hover:bg-surface-container-low"
              @click="showModal = false"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="h-11 px-5 rounded-lg bg-secondary text-on-secondary text-label-lg font-label-lg hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-2"
            >
              <span class="material-symbols-outlined text-[18px]">save</span>
              <span>{{ saving ? 'Menyimpan...' : editingCategory ? 'Simpan Perubahan' : 'Simpan Kategori' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
