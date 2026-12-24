import type { InjectionKey } from 'vue';
import type { LanguageVo } from '~/api/language';
import { fetchAllLanguages } from '~/api/language';
import type { CountryVo } from '~/api/country';
import { fetchAllCountries } from '~/api/country';
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';
import { fetchVideoMosaicTypePage } from '~/api/video-mosaic-type';
import type { VideoPublisherVo } from '~/api/video-publisher';
import { fetchVideoPublisherPage } from '~/api/video-publisher';
import type { VideoTagVo } from '~/api/video-tag';
import { fetchVideoTagPage } from '~/api/video-tag';
import type { ActressVo } from '~/api/actress';
import { fetchActressPage } from '~/api/actress';
import { getVideoMovieErrorMessage } from '~/api/video-movie';

const PAGE_SIZE = 100;
// 字典项通常不多；限制翻页次数，避免异常 totalPage 让请求停不下来。
const MAX_PAGES = 20;

interface PagedResult<T> {
  records: T[];
  totalPage: number;
}

async function collectPages<T>(
  loadPage: (pageNumber: number, pageSize: number) => Promise<PagedResult<T>>,
  isCurrent: () => boolean,
): Promise<T[]> {
  const collected: T[] = [];
  let pageNumber = 1;
  let totalPage = 0;

  while (pageNumber === 1 || pageNumber <= totalPage) {
    const page = await loadPage(pageNumber, PAGE_SIZE);
    if (!isCurrent()) return [];

    collected.push(...page.records);
    totalPage = Math.min(page.totalPage, MAX_PAGES);
    pageNumber += 1;
  }

  return collected;
}

/** 电影筛选和表单共用的语言、国家、马赛克类型、发行商、标签与演员选项。 */
export function useVideoMovieOptions() {
  const languages = ref<LanguageVo[]>([]);
  const countries = ref<CountryVo[]>([]);
  const mosaicTypes = ref<VideoMosaicTypeVo[]>([]);
  const publishers = ref<VideoPublisherVo[]>([]);
  const tags = ref<VideoTagVo[]>([]);
  const actresses = ref<ActressVo[]>([]);
  const optionsLoading = ref(false);
  const optionsError = ref('');

  let latestRequestId = 0;

  async function loadOptions(): Promise<void> {
    const requestId = ++latestRequestId;
    const isCurrent = () => requestId === latestRequestId;
    optionsLoading.value = true;
    optionsError.value = '';

    try {
      const [languageList, countryList, mosaicTypeList, publisherList, tagList, actressList] =
        await Promise.all([
          fetchAllLanguages(),
          fetchAllCountries(),
          collectPages(
            (pageNumber, pageSize) => fetchVideoMosaicTypePage({ pageNumber, pageSize }),
            isCurrent,
          ),
          collectPages(
            (pageNumber, pageSize) => fetchVideoPublisherPage({ pageNumber, pageSize }),
            isCurrent,
          ),
          collectPages(
            (pageNumber, pageSize) => fetchVideoTagPage({ pageNumber, pageSize }),
            isCurrent,
          ),
          collectPages(
            (pageNumber, pageSize) => fetchActressPage({ pageNumber, pageSize }),
            isCurrent,
          ),
        ]);

      if (!isCurrent()) return;

      languages.value = languageList;
      countries.value = countryList;
      mosaicTypes.value = mosaicTypeList;
      publishers.value = publisherList;
      tags.value = tagList;
      actresses.value = actressList;
    } catch (error: unknown) {
      if (!isCurrent()) return;

      optionsError.value = getVideoMovieErrorMessage(error, '选项加载失败，请稍后重试');
    } finally {
      if (isCurrent()) optionsLoading.value = false;
    }
  }

  onMounted(() => {
    void loadOptions();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    languages,
    countries,
    mosaicTypes,
    publishers,
    tags,
    actresses,
    optionsLoading,
    optionsError,
    reloadOptions: loadOptions,
  };
}

export type VideoMovieOptions = ReturnType<typeof useVideoMovieOptions>;

/** 默认布局加载一次，电影管理页与全局新建/编辑抽屉共用同一份选项。 */
export const videoMovieOptionsKey: InjectionKey<VideoMovieOptions> = Symbol('videoMovieOptions');
