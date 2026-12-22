<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import type { ActressTypeVo } from '~/api/actress-type';
import {
  deleteActressType,
  fetchActressTypeDetail,
  getActressTypeErrorMessage,
} from '~/api/actress-type';
import ActressTypeDeleteModal from '~/components/manager/actress-type/ActressTypeDeleteModal.vue';
import ActressTypeFormDrawer from '~/components/manager/actress-type/ActressTypeFormDrawer.vue';
import ActressTypePagination from '~/components/manager/actress-type/ActressTypePagination.vue';
import ActressTypeToolbar from '~/components/manager/actress-type/ActressTypeToolbar.vue';
import { useActressTypeList } from '~/composables/useActressTypeList';

useHead({ title: '演员类型 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const ActressTypeGrid = defineAsyncComponent(
  () => import('~/components/manager/actress-type/ActressTypeGrid.vue'),
);

const toast = useToast();
const {
  records,
  status,
  errorMessage,
  keyword,
  pageNumber,
  pageSize,
  totalRow,
  totalPage,
  search,
  reload,
  reloadAfterDelete,
  showLatest,
  goToPage,
  changePageSize,
} = useActressTypeList();

const searchText = ref('');
const editOpen = ref(false);
const editTarget = ref<ActressTypeVo | null>(null);
const editLoadingId = ref<string | null>(null);
const deleteOpen = ref(false);
const deleteTarget = ref<ActressTypeVo | null>(null);
const deletePending = ref(false);
const deleteError = ref('');

let overlayTrigger: HTMLElement | null = null;

const hasFilter = computed(() => keyword.value.length > 0);

function rememberOverlayTrigger(): void {
  const activeElement = document.activeElement;
  overlayTrigger = activeElement instanceof HTMLElement ? activeElement : null;
}

function restoreOverlayFocus(): void {
  const trigger = overlayTrigger;
  overlayTrigger = null;
  if (!trigger) return;

  void nextTick(() => {
    if (trigger.isConnected) {
      trigger.focus();
      return;
    }

    document.querySelector<HTMLElement>('.actress-type-toolbar .av-primary-button')?.focus();
  });
}

async function focusAfterListUpdate(): Promise<void> {
  await nextTick();
  if (document.activeElement && document.activeElement !== document.body) return;

  document.querySelector<HTMLElement>('.actress-type-toolbar__search-input input')?.focus();
}

function applySearch(): void {
  search(searchText.value);
}

function clearSearch(): void {
  searchText.value = '';
  search('');
}

function openCreate(): void {
  rememberOverlayTrigger();
  editTarget.value = null;
  editOpen.value = true;
}

async function handleEdit(row: ActressTypeVo): Promise<void> {
  if (editLoadingId.value) return;

  rememberOverlayTrigger();
  editLoadingId.value = row.id;

  try {
    editTarget.value = await fetchActressTypeDetail(row.id);
    editOpen.value = true;
  } catch (error: unknown) {
    toast.add({
      title: '加载详情失败',
      description: getActressTypeErrorMessage(error, '请稍后重试'),
      color: 'error',
    });
  } finally {
    editLoadingId.value = null;
  }
}

function handleDelete(row: ActressTypeVo): void {
  rememberOverlayTrigger();
  deleteTarget.value = row;
  deleteError.value = '';
  deleteOpen.value = true;
}

async function handleSaved(payload: {
  item: ActressTypeVo;
  mode: 'create' | 'edit';
}): Promise<void> {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.item.title,
    color: 'success',
  });

  if (payload.mode === 'create') {
    searchText.value = '';
    await showLatest();
  } else {
    await reload();
  }

  await focusAfterListUpdate();
}

async function confirmDelete(): Promise<void> {
  const target = deleteTarget.value;
  if (!target || deletePending.value) return;

  deletePending.value = true;
  deleteError.value = '';

  try {
    await deleteActressType(target.id);
    deleteOpen.value = false;
    deleteTarget.value = null;
    toast.add({ title: '已删除', description: target.title, color: 'success' });
    await reloadAfterDelete();
    await focusAfterListUpdate();
  } catch (error: unknown) {
    if (deleteTarget.value?.id === target.id) {
      deleteError.value = getActressTypeErrorMessage(error, '删除失败，请稍后重试');
    }
  } finally {
    deletePending.value = false;
  }
}

watch(deleteOpen, (isOpen) => {
  if (isOpen) return;
  deleteError.value = '';
  deleteTarget.value = null;
  restoreOverlayFocus();
});

watch(editOpen, (isOpen) => {
  if (!isOpen) restoreOverlayFocus();
});
</script>

<template>
  <main class="actress-type-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        演员类型
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">维护演员分类</p>
    </header>

    <ActressTypeToolbar
      v-model:search-text="searchText"
      @search="applySearch"
      @clear="clearSearch"
      @create="openCreate"
    />

    <section class="actress-type-page__card" aria-label="演员类型列表">
      <div class="actress-type-page__body">
        <ClientOnly>
          <ActressTypeGrid
            :rows="records"
            :status="status"
            :error-message="errorMessage"
            :has-filter="hasFilter"
            @edit="handleEdit"
            @delete="handleDelete"
            @retry="reload"
            @create="openCreate"
            @clear-filter="clearSearch"
          />
          <template #fallback>
            <div class="actress-type-page__boot" role="status">正在加载演员类型…</div>
          </template>
        </ClientOnly>
      </div>

      <ActressTypePagination
        :page="pageNumber"
        :page-size="pageSize"
        :total-row="totalRow"
        :total-page="totalPage"
        :disabled="status === 'loading'"
        @update:page="goToPage"
        @update:page-size="changePageSize"
      />
    </section>

    <ActressTypeFormDrawer v-model:open="editOpen" :target="editTarget" @saved="handleSaved" />

    <ActressTypeDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />
  </main>
</template>

<style scoped lang="scss">
.actress-type-page {
  --actress-type-surface: #fff;
  --actress-type-row-hover: rgba(24, 24, 27, 0.035);

  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--navbar-height) - 16px);
  padding: 16px;
  color: var(--ui-text);

  &__card {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--ui-border);
    border-radius: 14px;
    background-color: var(--actress-type-surface);
    box-shadow:
      0 1px 2px rgba(24, 24, 27, 0.04),
      0 18px 40px -32px rgba(24, 24, 27, 0.35);
  }

  &__body {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  &__boot {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--ui-text-muted);
    font-size: 12px;
  }
}

.dark .actress-type-page {
  --actress-type-surface: #1e1e21;
  --actress-type-row-hover: rgba(255, 255, 255, 0.055);

  .actress-type-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
