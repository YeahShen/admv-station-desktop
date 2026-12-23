import type { ActressVo } from '~/api/actress';

/** 列表展示用行：countryName 由国家/地区字典把 id 映射成名称，字典更新时一起刷新。 */
export interface ActressTableRow extends ActressVo {
  countryName: string;
}
