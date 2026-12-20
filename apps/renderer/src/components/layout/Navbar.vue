<script setup lang="ts"></script>

<template>
  <div class="w-full h-(--navbar-height) flex items-center justify-between drag">
    <div class="h-full w-(--sidebar-width) shrink-0 flex items-center justify-center">
      <div
        class="logo-sunken w-11 h-11 px-1 py-1 rounded-xl flex items-center justify-center relative top-2"
      >
        <NuxtIcon name="amy:favicon" :size="36" />
      </div>
    </div>

    <div class="flex-1 flex items-center justify-between h-full">
      <div class="h-full flex items-center px-4 pt-2">
        <span class="login-brand__name"><span class="text-primary">ADMV</span> STATION</span>
      </div>

      <div class="h-full w-fit flex items-center gap-6 px-4 pt-2">
        <UAvatar src="https://github.com/benjamincanac.png" size="sm" />

        <USeparator orientation="vertical" class="h-4 mx-2" />

        <AvWindowMinSize />

        <AvWindowClose />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
/* Logo 容器：向下凹陷、嵌入感。
   顶部内侧阴影（暗）+ 底部内侧高光（亮），模拟光源从上方照射凹陷区域 */
.logo-sunken {
  background: color-mix(in srgb, var(--ui-primary) 5%, transparent);
  box-shadow:
    inset 0 2px 4px rgba(0, 0, 0, 0.1),
    inset 0 -1px 2px rgba(255, 255, 255, 0.5);
}

.dark .logo-sunken {
  // 暗色下主色更亮（primary-400），提高底浓度让凹陷层次可见；阴影加重
  background: color-mix(in srgb, var(--ui-primary) 12%, transparent);
  box-shadow:
    inset 0 2px 4px rgba(0, 0, 0, 0.35),
    inset 0 -1px 2px rgba(255, 255, 255, 0.06);
}

.login-brand__name {
  font-family: 'Orbitron';
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0.18em;
  line-height: 1;
  color: var(--login-ink);
}
</style>
