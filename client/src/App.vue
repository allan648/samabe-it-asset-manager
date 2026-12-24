<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AppLayout from './components/layout/AppLayout.vue';
import ToastContainer from './components/common/ToastContainer.vue';
import DeviceHoverCard from './components/common/DeviceHoverCard.vue';

const route = useRoute();
const isPublicRoute = computed(() => Boolean(route.meta?.public));
</script>

<template>
  <RouterView v-if="isPublicRoute" />
  <AppLayout v-else>
    <RouterView />
  </AppLayout>
  <ToastContainer />
  <DeviceHoverCard />
</template>
