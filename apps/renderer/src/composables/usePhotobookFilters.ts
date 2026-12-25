import type { PhotobookListFilters } from '~/composables/usePhotobookList';
import { ALL_PHOTOBOOK_ACTRESSES_VALUE, ALL_PHOTOBOOK_FEATURED_VALUE } from '~/utils/photobook';

/** 写真集筛选栏的草稿条件：只有点击查询后才写回列表。 */
export function usePhotobookFilters(initial?: Partial<PhotobookListFilters>) {
  const initialFeatured = initial?.isFeatured;
  const keyword = ref(initial?.keyword ?? '');
  const actressId = ref(initial?.actressId || ALL_PHOTOBOOK_ACTRESSES_VALUE);
  const isFeatured = ref(
    initialFeatured === '0' || initialFeatured === '1'
      ? initialFeatured
      : ALL_PHOTOBOOK_FEATURED_VALUE,
  );

  function clearDraftFilters(): void {
    keyword.value = '';
    actressId.value = ALL_PHOTOBOOK_ACTRESSES_VALUE;
    isFeatured.value = ALL_PHOTOBOOK_FEATURED_VALUE;
  }

  function toQuery(): PhotobookListFilters {
    return {
      keyword: keyword.value,
      actressId: actressId.value === ALL_PHOTOBOOK_ACTRESSES_VALUE ? '' : actressId.value,
      isFeatured: isFeatured.value === ALL_PHOTOBOOK_FEATURED_VALUE ? '' : isFeatured.value,
    };
  }

  return {
    keyword,
    actressId,
    isFeatured,
    clearDraftFilters,
    toQuery,
  };
}
