<template>
  <div class="dashboard-shell">
    <Sidebar />

    <main
      class="main"
      :class="{ wide: dashboardStore.collapsed }"
    >
      <Header />

      <component
        :is="currentComponent"
      />
    </main>
  </div>
</template>

<script setup lang="ts">
import '../../assets/css/dashboard.css';
import { computed } from 'vue'
import Sidebar from '../../components/dashboard/sidebar.vue';
import Header from '../../components/dashboard/header.vue'

import DashboardHome from './pages/Home.vue'
import Sales from './pages/Sales.vue'
import Inventory from './pages/Inventory.vue'
import Upload from './pages/Upload.vue'
import Manage from './pages/Manage.vue'
import Order from './pages/Order.vue'
import Member from './pages/Member.vue'
import Messages from './pages/Messages.vue'

import { useDashboardStore } from '../../store/useDashboardStore.ts'

const dashboardStore =
  useDashboardStore()

const pageMap = {
  home: DashboardHome,
  sales: Sales,
  inventory: Inventory,
  upload: Upload,
  manage: Manage,
  order: Order,
  member: Member,
  messages: Messages,
}

const currentComponent = computed(() => {
  // Read the selected menu key from the store.
  const activeMenu = dashboardStore.activeMenu as keyof typeof pageMap

  // Look up and return the Vue component for that menu.
  return pageMap[activeMenu]
})

</script>

<style >

</style>