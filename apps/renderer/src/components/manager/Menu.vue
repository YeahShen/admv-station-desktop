<script setup lang="ts">
interface ManagerEntry {
  title: string;
  to: string;
  icon: string;
  /**
   * 额外算作这个入口的路径前缀。
   * 子页面与列表页不在同一层时用（单集页 /manager/video/seriesEpisode 属于「剧集」），
   * 否则进子页面后侧栏一个都不高亮。
   */
  match?: string[];
}

interface ManagerGroup {
  key: string;
  title: string;
  entries: ManagerEntry[];
}

const route = useRoute();

const groups: ManagerGroup[] = [
  {
    key: 'video',
    title: '视频',
    entries: [
      {
        title: '电影',
        to: '/manager/video/movie',
        icon: 'solar:reel-2-broken',
      },
      {
        title: '剧集',
        to: '/manager/video/series',
        icon: 'solar:playlist-minimalistic-broken',
        match: ['/manager/video/seriesEpisode'],
      },
      {
        title: 'Vlog',
        to: '/manager/video/vlog',
        icon: 'solar:chat-round-video-broken',
      },
    ],
  },
  {
    key: 'photobook',
    title: '写真',
    entries: [
      {
        title: '写真集',
        to: '/manager/photobook/list',
        icon: 'solar:gallery-minimalistic-broken',
        // 图片页不在侧栏里，但它是「写真集」的下级页面，进页面侧栏要还亮着
        match: ['/manager/photobook/photoList'],
      },
    ],
  },
  {
    key: 'performer',
    title: '创作者',
    entries: [
      {
        title: '创作者列表',
        to: '/manager/performer/list',
        icon: 'solar:map-arrow-square-broken',
      },
      {
        title: '分类列表',
        to: '/manager/performer/category',
        icon: 'solar:bill-list-broken',
      },
    ],
  },

  {
    key: 'videoSource',
    title: '视频资源',
    entries: [
      {
        title: '马赛克分类列表',
        to: '/manager/videoSource/mosaicType',
        icon: 'solar:gallery-circle-broken',
      },
      {
        title: '发行商列表',
        to: '/manager/videoSource/distributors',
        icon: 'solar:file-spreadsheet-broken',
      },
      {
        title: '视频标签',
        to: '/manager/videoSource/tag',
        icon: 'solar:tag-broken',
      },
    ],
  },
];

const totalEntries = computed(() =>
  // 总览入口不在 groups 里，计数时补上它，避免标题数字和链接数对不上。
  groups.reduce((total, group) => total + group.entries.length, 1),
);

const isOverview = computed(() => route.path === '/manager' || route.path === '/manager/');

/**
 * 一个入口可能对应多个路径前缀：单集页挂在 /manager/video/seriesEpisode，
 * 但它属于「剧集」，所以 entry.match 里的前缀也算命中。
 */
const isActive = (entry: ManagerEntry) => {
  const paths = [entry.to, ...(entry.match ?? [])];

  return paths.some((path) => route.path === path || route.path.startsWith(`${path}/`));
};
</script>

<template>
  <nav class="manager-menu" aria-label="管理菜单">
    <div class="manager-menu__header">
      <span class="manager-menu__heading">管理</span>
      <span class="manager-menu__total">{{ totalEntries }} 项</span>
    </div>

    <NuxtLink
      to="/manager"
      class="manager-menu__link"
      :class="{ 'is-active': isOverview }"
      :aria-current="isOverview ? 'page' : undefined"
    >
      <NuxtIcon name="solar:widget-5-broken" :size="16" class="manager-menu__icon" />
      <span class="manager-menu__label">总览</span>
    </NuxtLink>

    <section v-for="group in groups" :key="group.key" class="manager-menu__group">
      <h2 class="manager-menu__title">
        <span>{{ group.title }}</span>
        <span class="manager-menu__line" aria-hidden="true" />
        <span class="manager-menu__count">{{ group.entries.length }}</span>
      </h2>

      <ul class="manager-menu__list">
        <li v-for="entry in group.entries" :key="entry.to">
          <NuxtLink
            :to="entry.to"
            class="manager-menu__link"
            :class="{ 'is-active': isActive(entry) }"
            :aria-current="isActive(entry) ? 'page' : undefined"
          >
            <NuxtIcon :name="entry.icon" :size="16" class="manager-menu__icon" />
            <span class="manager-menu__label">{{ entry.title }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </nav>
</template>

<style lang="scss" scoped>
.manager-menu {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 12px 20px;

  &__header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 0 8px;
  }

  &__heading {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.25;
    color: var(--ui-text-highlighted);
  }

  &__total {
    font-size: 12px;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
    color: color-mix(in srgb, var(--ui-text-muted) 65%, var(--ui-text-highlighted));
  }

  &__group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 8px;
    font-size: 11px;
    font-weight: 500;
    line-height: 1.5;
    color: color-mix(in srgb, var(--ui-text-muted) 65%, var(--ui-text-highlighted));
  }

  &__line {
    flex: 1;
    height: 1px;
    background-color: var(--ui-border);
  }

  &__count {
    font-variant-numeric: tabular-nums;
    color: color-mix(in srgb, var(--ui-text-muted) 65%, var(--ui-text-highlighted));
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__link {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    padding: 0 8px;
    border-radius: 8px;
    font-size: 13px;
    line-height: 1.5;
    color: var(--ui-text-toned);
    text-decoration: none;
    transition:
      background-color 140ms ease,
      color 140ms ease;

    &:hover {
      background-color: color-mix(in srgb, var(--ui-text) 5%, transparent);
      color: var(--ui-text-highlighted);
    }

    &:focus-visible {
      // 纯 primary 黄在浅色底上的对比度不足 3:1，掺入正文色保证焦点环可见
      outline: 2px solid color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
      outline-offset: 1px;
    }

    &.is-active {
      background-color: color-mix(in srgb, var(--ui-primary) 16%, transparent);
      color: var(--ui-text-highlighted);
      font-weight: 500;
    }
  }

  &__icon {
    flex-shrink: 0;
  }

  &__label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .manager-menu__link {
    transition: none;
  }
}
</style>
