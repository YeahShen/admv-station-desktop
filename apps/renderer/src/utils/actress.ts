/**
 * Reka UI 的 SelectItem 不接受空字符串作为 value（空串被保留给「清空选中」）。
 * 演员类型是可选字段，筛选器又需要「全部类型」这一项，所以用哨兵值表达这两层含义，
 * 发请求前再还原成空串（后端把空串视为未选择/清空）。
 */
export const ALL_ACTRESS_TYPES_VALUE = '__all_actress_types__';

export const NO_ACTRESS_TYPE_VALUE = '__no_actress_type__';

/** 国家/地区筛选项的「全部」与表单里的「未选择」，同样用哨兵值避开空字符串 value。 */
export const ALL_COUNTRIES_VALUE = '__all_countries__';

export const NO_COUNTRY_VALUE = '__no_country__';
