import type { VlogListFilters } from '~/composables/useVideoVlogList';
import { ALL_VLOG_ACTRESSES_VALUE } from '~/utils/vlog';

/** Vlog 筛选栏的草稿条件：只有点击查询后才写回列表。 */
export function useVideoVlogFilters() {
  const keyword = ref('');
  const actressId = ref(ALL_VLOG_ACTRESSES_VALUE);
  const status = ref('');

  function clearDraftFilters(): void {
    keyword.value = '';
    actressId.value = ALL_VLOG_ACTRESSES_VALUE;
    status.value = '';
  }

  function toQuery(): VlogListFilters {
    return {
      keyword: keyword.value,
      actressId: actressId.value === ALL_VLOG_ACTRESSES_VALUE ? '' : actressId.value,
      status: status.value,
    };
  }

  return {
    keyword,
    actressId,
    status,
    clearDraftFilters,
    toQuery,
  };
}
