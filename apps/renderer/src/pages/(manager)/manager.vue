<script setup lang="ts">
// 管理端下所有页面在切换菜单后保留组件实例、筛选条件、分页与 AG Grid 状态。
// 父级 manager.vue 本身也缓存，离开管理端再返回时这层子页面缓存不会被销毁。
definePageMeta({ keepalive: true, nameSpace: 'manager' });
</script>

<template>
  <LayoutMainContainerWithSideMenu>
    <template #side>
      <ManagerMenu />
    </template>

    <NuxtPage keepalive />
  </LayoutMainContainerWithSideMenu>
</template>

<style lang="scss"></style>
