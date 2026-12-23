<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import type { ActressVo } from '~/api/actress';
import { deleteActress, fetchActressDetail, getActressErrorMessage } from '~/api/actress';
import AvPagination from '~/components/av/AvPagination.vue';
import ActressDeleteModal from '~/components/manager/actress/ActressDeleteModal.vue';
import ActressFormDrawer from '~/components/manager/actress/ActressFormDrawer.vue';
import ActressToolbar from '~/components/manager/actress/ActressToolbar.vue';
import { useActressList } from '~/composables/useActressList';
import { useActressTypeOptions } from '~/composables/useActressTypeOptions';
import { useCountryOptions } from '~/composables/useCountryOptions';
import type { ActressTableRow } from '~/types/actress';
import { ALL_ACTRESS_TYPES_VALUE, ALL_COUNTRIES_VALUE } from '~/utils/actress';

useHead({ title: '演员管理 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const ActressGrid = defineAsyncComponent(
  () => import('~/components/manager/actress/ActressGrid.vue'),
);

const toast = useToast();
const {
  records,
  status,
  errorMessage,
  hasFilter,
  pageNumber,
  pageSize,
  totalRow,
  totalPage,
  search,
  reload,
  reloadAfterDelete,
  resetAndReload,
  goToPage,
  changePageSize,
} = useActressList();
const { typeOptions, typeLabels, typeOptionsLoading, typeOptionsError, reloadTypeOptions } =
  useActressTypeOptions();
const { countries, countryLabels, countriesLoading, countriesError, reloadCountries } =
  useCountryOptions();

const tableRows = computed<ActressTableRow[]>(() =>
  records.value.map((row) => ({
    ...row,
    countryName: row.country ? (countryLabels.value[row.country] ?? row.country) : '',
  })),
);

// 草稿筛选条件：用户改了输入框但还没点「查询」时，不改变已应用的列表条件。
const draftKeyword = ref('');
const draftType = ref(ALL_ACTRESS_TYPES_VALUE);
const draftCountry = ref(ALL_COUNTRIES_VALUE);

const editOpen = ref(false);
const editTarget = ref<ActressVo | null>(null);
const editLoadingId = ref<string | null>(null);
const deleteOpen = ref(false);
const deleteTarget = ref<ActressVo | null>(null);
const deletePending = ref(false);
const deleteError = ref('');

let overlayTrigger: HTMLElement | null = null;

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

    document.querySelector<HTMLElement>('.actress-toolbar .av-primary-button')?.focus();
  });
}

async function focusAfterListUpdate(): Promise<void> {
  await nextTick();
  if (document.activeElement && document.activeElement !== document.body) return;

  document.querySelector<HTMLElement>('.actress-toolbar__keyword input')?.focus();
}

function applySearch(): void {
  search({
    keyword: draftKeyword.value,
    type: draftType.value === ALL_ACTRESS_TYPES_VALUE ? '' : draftType.value,
    country: draftCountry.value === ALL_COUNTRIES_VALUE ? '' : draftCountry.value,
  });
}

function resetFilters(): void {
  draftKeyword.value = '';
  draftType.value = ALL_ACTRESS_TYPES_VALUE;
  draftCountry.value = ALL_COUNTRIES_VALUE;
  search({ keyword: '', type: '', country: '' });
}

function openCreate(): void {
  rememberOverlayTrigger();
  editTarget.value = null;
  editOpen.value = true;
}

async function handleEdit(row: ActressVo): Promise<void> {
  if (editLoadingId.value) return;

  rememberOverlayTrigger();
  editLoadingId.value = row.id;

  try {
    editTarget.value = await fetchActressDetail(row.id);
    editOpen.value = true;
  } catch (error: unknown) {
    toast.add({
      title: '加载详情失败',
      description: getActressErrorMessage(error, '请稍后重试'),
      color: 'error',
    });
  } finally {
    editLoadingId.value = null;
  }
}

function handleDelete(row: ActressVo): void {
  rememberOverlayTrigger();
  deleteTarget.value = row;
  deleteError.value = '';
  deleteOpen.value = true;
}

async function handleSaved(payload: { item: ActressVo; mode: 'create' | 'edit' }): Promise<void> {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.item.name,
    color: 'success',
  });

  if (payload.mode === 'create') {
    draftKeyword.value = '';
    draftType.value = ALL_ACTRESS_TYPES_VALUE;
    draftCountry.value = ALL_COUNTRIES_VALUE;
    await resetAndReload();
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
    await deleteActress(target.id);
    deleteOpen.value = false;
    deleteTarget.value = null;
    toast.add({ title: '已删除', description: target.name, color: 'success' });
    await reloadAfterDelete();
    await focusAfterListUpdate();
  } catch (error: unknown) {
    if (deleteTarget.value?.id === target.id) {
      deleteError.value = getActressErrorMessage(error, '删除失败，请稍后重试');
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
  <main class="actress-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        演员管理
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">
        维护演员资料与头像
      </p>
    </header>

    <ActressToolbar
      v-model:keyword="draftKeyword"
      v-model:type="draftType"
      v-model:country="draftCountry"
      :type-options="typeOptions"
      :type-options-loading="typeOptionsLoading"
      :type-options-error="typeOptionsError"
      :countries="countries"
      :countries-loading="countriesLoading"
      :countries-error="countriesError"
      :has-filter="hasFilter"
      @search="applySearch"
      @reset="resetFilters"
      @create="openCreate"
      @retry-types="reloadTypeOptions"
      @retry-countries="reloadCountries"
    />

    <section class="actress-page__card" aria-label="演员列表">
      <div class="actress-page__body">
        <ClientOnly>
          <ActressGrid
            :rows="tableRows"
            :status="status"
            :type-labels="typeLabels"
            :error-message="errorMessage"
            :has-filter="hasFilter"
            :editing-id="editLoadingId"
            @edit="handleEdit"
            @delete="handleDelete"
            @retry="reload"
            @create="openCreate"
            @clear-filter="resetFilters"
          />
          <template #fallback>
            <div class="actress-page__boot" role="status">正在加载演员…</div>
          </template>
        </ClientOnly>
      </div>

      <AvPagination
        :page="pageNumber"
        :page-size="pageSize"
        :total-row="totalRow"
        :total-page="totalPage"
        :disabled="status === 'loading'"
        @update:page="goToPage"
        @update:page-size="changePageSize"
      />
    </section>

    <ActressFormDrawer
      v-model:open="editOpen"
      :target="editTarget"
      :type-options="typeOptions"
      :countries="countries"
      :countries-loading="countriesLoading"
      :countries-error="countriesError"
      @saved="handleSaved"
      @retry-countries="reloadCountries"
    />

    <ActressDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />
  </main>
</template>

<style scoped lang="scss">
.actress-page {
  --actress-surface: #fff;
  --actress-row-hover: rgba(24, 24, 27, 0.035);
  --av-surface: var(--actress-surface);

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
    background-color: var(--actress-surface);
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

.dark .actress-page {
  --actress-surface: #1e1e21;
  --actress-row-hover: rgba(255, 255, 255, 0.055);

  .actress-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
