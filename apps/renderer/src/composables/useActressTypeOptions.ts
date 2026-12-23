import type { ActressTypeVo } from '~/api/actress-type';
import { fetchActressTypePage, getActressTypeErrorMessage } from '~/api/actress-type';

const PAGE_SIZE = 100;
// 演员类型通常只有几十个；这里限制翻页次数，避免异常 totalPage 让请求停不下来。
const MAX_PAGES = 20;

/** 演员下拉选项来自「演员类型」接口；接口单页最多 100 条，这里翻页取全。 */
export function useActressTypeOptions() {
  const typeOptions = ref<ActressTypeVo[]>([]);
  const typeOptionsLoading = ref(false);
  const typeOptionsError = ref('');

  const typeLabels = computed<Record<string, string>>(() =>
    Object.fromEntries(typeOptions.value.map((option) => [option.id, option.title])),
  );

  let latestRequestId = 0;

  async function loadTypeOptions(): Promise<void> {
    const requestId = ++latestRequestId;
    typeOptionsLoading.value = true;
    typeOptionsError.value = '';

    try {
      const collected: ActressTypeVo[] = [];
      let pageNumber = 1;
      let totalPage = 1;

      do {
        const page = await fetchActressTypePage({ pageNumber, pageSize: PAGE_SIZE });
        if (requestId !== latestRequestId) return;

        collected.push(...page.records);
        totalPage = Math.min(page.totalPage, MAX_PAGES);
        pageNumber += 1;
      } while (pageNumber <= totalPage);

      typeOptions.value = collected;
    } catch (error: unknown) {
      if (requestId !== latestRequestId) return;

      typeOptionsError.value = getActressTypeErrorMessage(error, '类型加载失败');
    } finally {
      if (requestId === latestRequestId) typeOptionsLoading.value = false;
    }
  }

  onMounted(() => {
    void loadTypeOptions();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    typeOptions,
    typeLabels,
    typeOptionsLoading,
    typeOptionsError,
    reloadTypeOptions: loadTypeOptions,
  };
}
