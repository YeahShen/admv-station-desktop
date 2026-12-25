import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type { ActressVo } from '~/api/actress';
import type { CountryVo } from '~/api/country';
import type { LanguageVo } from '~/api/language';
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';
import type { VideoPublisherVo } from '~/api/video-publisher';
import type { VideoTagVo } from '~/api/video-tag';
import type { SeriesSelectItem, VideoSeriesVo } from '~/types/series';
import {
  NO_SERIES_COUNTRY_VALUE,
  NO_SERIES_LANGUAGE_VALUE,
  NO_SERIES_MOSAIC_TYPE_VALUE,
  NO_SERIES_PUBLISHER_VALUE,
} from '~/utils/series';

interface VideoSeriesFormItemsOptions {
  languages: MaybeRefOrGetter<LanguageVo[]>;
  countries: MaybeRefOrGetter<CountryVo[]>;
  mosaicTypes: MaybeRefOrGetter<VideoMosaicTypeVo[]>;
  publishers: MaybeRefOrGetter<VideoPublisherVo[]>;
  tags: MaybeRefOrGetter<VideoTagVo[]>;
  actresses: MaybeRefOrGetter<ActressVo[]>;
}

interface NamedOption {
  id: string;
  label: string;
}

function buildSingleItems(
  placeholder: string,
  placeholderValue: string,
  options: NamedOption[],
  current: NamedOption | null,
): SeriesSelectItem[] {
  const items: SeriesSelectItem[] = [
    { label: placeholder, value: placeholderValue },
    ...options.map((option) => ({ label: option.label, value: option.id })),
  ];

  // 选项尚未加载或关联项已被删除时，仍保留当前值避免下拉显示为空。
  if (current?.id && !items.some((item) => item.value === current.id)) {
    items.push({ label: current.label, value: current.id });
  }

  return items;
}

/** 把接口字典映射为表单下拉选项；编辑时补齐当前已关联但不在选项列表里的项。 */
export function useVideoSeriesFormItems(
  target: MaybeRefOrGetter<VideoSeriesVo | null>,
  options: VideoSeriesFormItemsOptions,
) {
  const currentTarget = computed(() => toValue(target));

  const languageItems = computed(() => {
    const current = currentTarget.value?.language;
    return buildSingleItems(
      '选择语言',
      NO_SERIES_LANGUAGE_VALUE,
      toValue(options.languages).map((language) => ({ id: language.id, label: language.name })),
      current ? { id: current.id, label: current.name } : null,
    );
  });

  const countryItems = computed(() => {
    const current = currentTarget.value?.country;
    return buildSingleItems(
      '选择国家/地区',
      NO_SERIES_COUNTRY_VALUE,
      toValue(options.countries).map((country) => ({ id: country.id, label: country.name })),
      current ? { id: current.id, label: current.name } : null,
    );
  });

  const mosaicTypeItems = computed(() => {
    const current = currentTarget.value?.mosaicType;
    return buildSingleItems(
      '未选择',
      NO_SERIES_MOSAIC_TYPE_VALUE,
      toValue(options.mosaicTypes).map((item) => ({ id: item.id, label: item.title })),
      current ? { id: current.id, label: current.title } : null,
    );
  });

  const publisherItems = computed(() => {
    const current = currentTarget.value?.publisher;
    return buildSingleItems(
      '未选择',
      NO_SERIES_PUBLISHER_VALUE,
      toValue(options.publishers).map((item) => ({ id: item.id, label: item.name })),
      current ? { id: current.id, label: current.name } : null,
    );
  });

  const tagItems = computed<SeriesSelectItem[]>(() => {
    const items: SeriesSelectItem[] = toValue(options.tags).map((tag) => ({
      label: tag.title,
      value: tag.id,
    }));
    for (const tag of currentTarget.value?.tags ?? []) {
      if (!items.some((item) => item.value === tag.id)) {
        items.push({ label: tag.title, value: tag.id });
      }
    }
    return items;
  });

  const actressItems = computed<SeriesSelectItem[]>(() => {
    const items: SeriesSelectItem[] = toValue(options.actresses).map((actress) => ({
      label: actress.name,
      value: actress.id,
    }));
    for (const actress of currentTarget.value?.actresses ?? []) {
      if (!items.some((item) => item.value === actress.id)) {
        items.push({ label: actress.name, value: actress.id });
      }
    }
    return items;
  });

  return {
    languageItems,
    countryItems,
    mosaicTypeItems,
    publisherItems,
    tagItems,
    actressItems,
  };
}
