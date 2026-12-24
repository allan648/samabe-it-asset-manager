import { createRouter, createWebHistory } from 'vue-router';

import HomeView from '../views/HomeView.vue';
import InventoryView from '../views/InventoryView.vue';
import RoomsView from '../views/RoomsView.vue';
import VillaMapView from '../views/VillaMapView.vue';
import CategoriesView from '../views/CategoriesView.vue';
import MutationView from '../views/MutationView.vue';
import LoginView from '../views/LoginView.vue';

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { title: 'Login Staf IT', public: true }
  },
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: 'Beranda Operasional', nav: 'home' }
  },
  {
    path: '/inventaris',
    name: 'inventory',
    component: InventoryView,
    meta: { title: 'Inventaris & Quantity', nav: 'inventory' }
  },
  {
    path: '/kamar',
    name: 'rooms',
    component: RoomsView,
    meta: { title: 'Room, Storage & Area', nav: 'rooms' }
  },
  {
    path: '/villa',
    name: 'villas',
    component: VillaMapView,
    meta: { title: 'Peta Villa & Aset IT', nav: 'villas' }
  },
  {
    path: '/kategori',
    name: 'categories',
    component: CategoriesView,
    meta: { title: 'Kategori Barang', nav: 'categories' }
  },
  {
    path: '/mutasi',
    name: 'mutation',
    component: MutationView,
    meta: { title: 'Mutasi & Pertukaran Antar-Kamar', nav: 'mutation' }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  }
});

router.beforeEach((to) => {
  const token = localStorage.getItem('samabe_auth_token');
  if (!to.meta?.public && !token) {
    return { path: '/login' };
  }
  if (to.path === '/login' && token) {
    return { path: '/' };
  }
  return true;
});

router.afterEach((to) => {
  const title = to.meta?.title ? `${to.meta.title} — Samabe IT Asset` : 'Samabe IT Asset';
  document.title = title;
});

export default router;
