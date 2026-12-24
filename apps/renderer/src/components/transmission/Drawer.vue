<script setup lang="ts">
import TaskList from './TaskList.vue';

const store = useTransmissionStore();
const toast = useToast();
const actionPendingId = ref<string | null>(null);
const activeTab = ref('uploading');

const open = computed({
  get: () => store.openDrawer,
  set: (value: boolean) => store.setDrawerOpen(value),
});

const drawerUi = {
  content: 'transmission-drawer w-[440px] max-w-[calc(100vw-2rem)] h-full max-h-screen',
  container: 'h-full min-h-0 w-full gap-0 overflow-hidden p-0',
  header: 'shrink-0 border-b border-default px-5 py-4',
  title: 'text-[15px] font-semibold',
  body: 'transmission-drawer__body min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4',
};

const tabsUi = {
  root: 'w-full items-stretch gap-3',
  list: 'w-full items-center gap-5 border-b border-default p-0',
  indicator: 'h-0.5 -bottom-px rounded-full bg-primary',
  trigger: 'justify-start gap-1.5 px-0 pt-1 pb-2 outline-primary',
  content: 'focus-visible:outline-none',
};

const tabItems = computed(() => [
  { label: '上传中', value: 'uploading', slot: 'uploading', count: store.uploadList.length },
  { label: '已完成', value: 'finish', slot: 'finish', count: store.finishList.length },
]);

const showInitialLoading = computed(() => store.loading && store.totalCount === 0);
const showInitialError = computed(
  () => !store.loading && Boolean(store.loadError) && store.totalCount === 0,
);

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    void store.refresh();
    void nextTick(() => {
      // Reka UI 用焦点陷阱和 aria-hidden 把背景移出无障碍树，但不输出 aria-modal。
      document
        .querySelector<HTMLElement>('.transmission-drawer')
        ?.setAttribute('aria-modal', 'true');
    });
  },
  { immediate: true },
);

async function runTaskAction(
  id: string,
  failureTitle: string,
  action: (id: string) => Promise<void>,
): Promise<void> {
  if (actionPendingId.value) return;

  actionPendingId.value = id;

  try {
    await action(id);
  } catch (error: unknown) {
    toast.add({
      title: failureTitle,
      description: error instanceof Error && error.message ? error.message : '请稍后重试',
      color: 'error',
    });
  } finally {
    actionPendingId.value = null;
  }
}

function handlePause(id: string): void {
  void runTaskAction(id, '暂停失败', (taskId) => store.pauseTask(taskId));
}

function handleStart(id: string): void {
  void runTaskAction(id, '继续上传失败', (taskId) => store.startTask(taskId));
}

function handleDelete(id: string): void {
  void runTaskAction(id, '删除失败', (taskId) => store.deleteTask(taskId));
}
</script>

<template>
  <UDrawer
    v-model:open="open"
    direction="right"
    title="上传任务"
    :handle="false"
    :handle-only="true"
    :close="true"
    :ui="drawerUi"
  >
    <template #actions>
      <UTooltip text="刷新">
        <UButton
          icon="solar:refresh-outline"
          color="neutral"
          variant="ghost"
          size="sm"
          square
          aria-label="刷新上传任务"
          :loading="store.loading"
          :disabled="store.loading"
          @click="store.refresh()"
        />
      </UTooltip>
    </template>

    <template #body>
      <div v-if="showInitialLoading" class="transmission-skeleton" role="status" aria-live="polite">
        <span class="sr-only">正在加载上传任务</span>
        <div v-for="index in 3" :key="index" class="transmission-skeleton__row" aria-hidden="true">
          <span class="transmission-skeleton__icon" />
          <div class="transmission-skeleton__lines">
            <span class="transmission-skeleton__title" />
            <span class="transmission-skeleton__bar" />
            <span class="transmission-skeleton__meta" />
          </div>
        </div>
      </div>

      <div v-else-if="showInitialError" class="transmission-state" role="alert">
        <span class="transmission-state__icon" aria-hidden="true">
          <UIcon name="solar:danger-circle-broken" size="24" />
        </span>
        <h2 class="transmission-state__title">上传任务加载失败</h2>
        <p class="transmission-state__desc">{{ store.loadError }}</p>
        <UButton
          label="重试"
          color="neutral"
          variant="outline"
          size="sm"
          :loading="store.loading"
          @click="store.refresh()"
        />
      </div>

      <template v-else>
        <div v-if="store.loadError" class="transmission-alert" role="alert">
          <UIcon
            name="solar:danger-circle-broken"
            size="18"
            class="transmission-alert__icon"
            aria-hidden="true"
          />
          <span class="transmission-alert__text">{{ store.loadError }}</span>
          <UButton
            label="重试"
            color="neutral"
            variant="outline"
            size="xs"
            :loading="store.loading"
            @click="store.refresh()"
          />
        </div>

        <UTabs
          v-model="activeTab"
          class="transmission-tabs"
          :items="tabItems"
          variant="link"
          color="neutral"
          size="sm"
          :ui="tabsUi"
        >
          <template #trailing="{ item }">
            <span class="transmission-tab-count" :class="{ 'is-active': activeTab === item.value }">
              {{ item.count }}
            </span>
          </template>

          <template #uploading>
            <TaskList
              :tasks="store.uploadList"
              empty-icon="solar:cloud-upload-broken"
              empty-title="暂无上传中的任务"
              empty-description="新建电影并选择视频后会开始上传。"
              :pending-id="actionPendingId"
              @pause="handlePause"
              @start="handleStart"
              @delete="handleDelete"
            />
          </template>

          <template #finish>
            <TaskList
              :tasks="store.finishList"
              empty-icon="solar:check-circle-broken"
              empty-title="暂无已完成的任务"
              :pending-id="actionPendingId"
              @pause="handlePause"
              @start="handleStart"
              @delete="handleDelete"
            />
          </template>
        </UTabs>
      </template>
    </template>
  </UDrawer>
</template>

<style scoped lang="scss">
.transmission-skeleton {
  display: flex;
  flex-direction: column;
  gap: 6px;

  &__row {
    display: flex;
    gap: 8px;
    padding: 12px;
    border-radius: 10px;
    background-color: color-mix(in srgb, var(--ui-text) 3%, transparent);
    animation: transmission-skeleton-pulse 1.6s ease-in-out infinite;
  }

  &__icon {
    flex: none;
    width: 20px;
    height: 20px;
    margin-top: 2px;
    border-radius: 6px;
    background-color: color-mix(in srgb, var(--ui-text) 7%, transparent);
  }

  &__lines {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    padding-top: 2px;
  }

  &__title,
  &__bar,
  &__meta {
    display: block;
    border-radius: 4px;
    background-color: color-mix(in srgb, var(--ui-text) 7%, transparent);
  }

  &__title {
    width: 55%;
    height: 12px;
  }

  &__bar {
    width: 100%;
    height: 4px;
    border-radius: 999px;
  }

  &__meta {
    width: 35%;
    height: 10px;
  }
}

.transmission-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 56px 16px;
  text-align: center;

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    margin-bottom: 4px;
    border-radius: 999px;
    background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
    color: var(--ui-error);
  }

  &__title {
    margin: 0;
    color: var(--ui-text-highlighted);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
  }

  &__desc {
    margin: 0 0 8px;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.6;
    overflow-wrap: anywhere;
  }
}

.transmission-alert {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--ui-error) 18%, transparent);
  border-radius: 8px;
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
  font-size: 12px;
  line-height: 1.5;
  user-select: text;

  &__icon {
    flex: none;
  }

  &__text {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
}

.transmission-tabs {
  :deep([role='tab']:focus-visible) {
    outline: 2px solid var(--ui-primary);
    outline-offset: 2px;
  }
}

.transmission-tab-count {
  color: var(--ui-text-muted);
  font-size: 11px;
  font-weight: 500;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  transition: color 120ms ease;

  &.is-active {
    color: var(--ui-text-highlighted);
  }
}

:global(.transmission-drawer__body) {
  scrollbar-width: thin;
  scrollbar-color: var(--ui-scrollbar-muted) transparent;
}

:global(.transmission-drawer__body::-webkit-scrollbar) {
  width: 8px;
  height: 8px;
}

:global(.transmission-drawer__body::-webkit-scrollbar-thumb) {
  border-radius: 4px;
  background: var(--ui-scrollbar-muted);
}

:global(.transmission-drawer__body::-webkit-scrollbar-thumb:hover) {
  background: var(--ui-scrollbar-toned);
}

@keyframes transmission-skeleton-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .transmission-skeleton__row,
  .transmission-tab-count {
    animation: none;
    transition: none;
  }
}
</style>
