import { themeQuartz } from 'ag-grid-community';

/**
 * 使用 AG Grid 官方 Theming API，把颜色映射到应用语义 token。
 * 卡片面使用 --data-grid-*，因为 Nuxt UI 的 neutral 偏蓝，无法直接复用 --ui-bg。
 */
export const dataGridTheme = themeQuartz.withParams({
  accentColor: 'var(--ui-primary)',
  backgroundColor: 'var(--data-grid-surface)',
  browserColorScheme: 'inherit',
  borderColor: 'var(--ui-border)',
  borderRadius: 8,
  cellHorizontalPadding: 12,
  cellTextColor: 'var(--ui-text-toned)',
  checkboxCheckedBackgroundColor: 'var(--ui-primary)',
  checkboxCheckedBorderColor: 'var(--ui-primary)',
  checkboxCheckedShapeColor: 'var(--color-primary-950)',
  chromeBackgroundColor: 'color-mix(in srgb, var(--ui-primary) 4%, var(--data-grid-surface))',
  dataFontSize: 13,
  fontFamily: 'inherit',
  fontSize: 13,
  foregroundColor: 'var(--ui-text-toned)',
  headerBackgroundColor: 'color-mix(in srgb, var(--ui-primary) 4%, var(--data-grid-surface))',
  headerColumnBorder: false,
  headerFontSize: 11,
  headerFontWeight: 500,
  headerHeight: 36,
  headerTextColor: 'var(--ui-text-dimmed)',
  iconColor: 'var(--ui-text-muted)',
  iconSize: 16,
  menuBackgroundColor: 'var(--data-grid-surface)',
  oddRowBackgroundColor: 'var(--data-grid-surface)',
  panelBackgroundColor: 'var(--data-grid-surface)',
  rowHeight: 46,
  rowHoverColor: 'color-mix(in srgb, var(--ui-text) 4%, transparent)',
  scrollbarThumbColor: 'var(--ui-scrollbar-muted)',
  scrollbarTrackColor: 'transparent',
  scrollbarWidth: 'thin',
  selectedRowBackgroundColor: 'color-mix(in srgb, var(--ui-primary) 18%, transparent)',
  spacing: 6,
  subtleTextColor: 'var(--ui-text-muted)',
  wrapperBorder: false,
  wrapperBorderRadius: 0,
});
