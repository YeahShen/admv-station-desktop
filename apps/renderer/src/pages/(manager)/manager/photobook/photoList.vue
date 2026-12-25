<script setup lang="ts">
import type { PhotobookImageVo, PhotobookVo } from '~/types/photobook';
import { fetchPhotobookDetail, getPhotobookErrorMessage } from '~/api/photobook';
import AvScrollbar from '~/components/av/scrollbar/index.vue';
import PhotobookImageGallery from '~/components/manager/photobook/PhotobookImageGallery.vue';
import PhotobookImageUploader from '~/components/manager/photobook/PhotobookImageUploader.vue';
import PhotobookInfo from '~/components/manager/photobook/PhotobookInfo.vue';
import { patchCachedPhotobookImageCount } from '~/composables/usePhotobookList';
import { videoFormOptionsKey } from '~/composables/useVideoFormOptions';

useHead({ title: '写真集图片 · ADMV STATION' });

type DetailStatus = 'loading' | 'ready' | 'error';

const toast = useToast();
const route = useRoute();
const photobookOptions = inject(videoFormOptionsKey);
if (!photobookOptions) throw new Error('演员选项未初始化');
const { actresses } = photobookOptions;

const photobookId = computed(() => {
  const value = route.query.photobookId;
  return typeof value === 'string' ? value.trim() : '';
});
const photobook = ref<PhotobookVo | null>(null);
const uploadedImages = ref<PhotobookImageVo[]>([]);
const status = ref<DetailStatus>('loading');
const errorMessage = ref('');
let latestRequestId = 0;

const actressName = computed(() => {
  const current = photobook.value;
  if (!current) return '';

  const actress = actresses.value.find((item) => item.id === current.actressId);
  return actress?.name ?? (current.actressId ? `演员 #${current.actressId}` : '—');
});

const subtitle = computed(() =>
  status.value === 'ready' && photobook.value ? photobook.value.title : '批量上传写真集图片',
);

async function loadDetail(): Promise<void> {
  const id = photobookId.value;
  const requestId = ++latestRequestId;
  photobook.value = null;
  errorMessage.value = '';

  if (!id) {
    status.value = 'error';
    return;
  }

  status.value = 'loading';

  try {
    const detail = await fetchPhotobookDetail(id);
    if (requestId !== latestRequestId) return;

    photobook.value = detail;
    status.value = 'ready';
  } catch (error: unknown) {
    if (requestId !== latestRequestId) return;

    errorMessage.value = getPhotobookErrorMessage(error, '加载失败，请稍后重试');
    status.value = 'error';
  }
}

function handleUploaded(images: PhotobookImageVo[]): void {
  const current = photobook.value;
  if (!current) return;

  uploadedImages.value = [...uploadedImages.value, ...images];
  const imageCount = current.imageCount + images.length;
  photobook.value = { ...current, imageCount };
  patchCachedPhotobookImageCount(current.id, imageCount);
  toast.add({
    title: '已上传',
    description: `${images.length} 张图片`,
    color: 'success',
  });
}

function goBack(): void {
  void navigateTo('/manager/photobook/list');
}

watch(photobookId, () => {
  uploadedImages.value = [];
  void loadDetail();
});

onMounted(() => {
  void loadDetail();
});

onScopeDispose(() => {
  latestRequestId += 1;
});
</script>

<template>
  <main class="photobook-images-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        图片管理
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">
        {{ subtitle }}
      </p>
      <UButton
        label="返回列表"
        icon="solar:alt-arrow-left-outline"
        color="neutral"
        variant="outline"
        size="md"
        class="ms-auto flex-none"
        @click="goBack"
      />
    </header>

    <section class="photobook-images-page__card" aria-label="写真集图片管理">
      <div v-if="!photobookId" class="photobook-images-page__state">
        <span
          class="photobook-images-page__state-icon photobook-images-page__state-icon--primary"
          aria-hidden="true"
        >
          <NuxtIcon name="solar:gallery-minimalistic-broken" :size="26" />
        </span>
        <h2 class="photobook-images-page__state-title">缺少写真集参数</h2>
        <p class="photobook-images-page__state-text">请从写真集列表进入图片管理。</p>
        <div class="photobook-images-page__state-actions">
          <UButton
            label="返回写真集列表"
            color="primary"
            size="md"
            class="av-primary-button"
            @click="goBack"
          />
        </div>
      </div>

      <div
        v-else-if="status === 'loading'"
        class="photobook-images-page__state"
        role="status"
        aria-live="polite"
      >
        <UIcon
          name="solar:refresh-outline"
          size="20"
          class="photobook-images-page__spinner"
          aria-hidden="true"
        />
        <span class="photobook-images-page__state-text">正在加载写真集…</span>
      </div>

      <div v-else-if="status === 'error'" class="photobook-images-page__state" role="alert">
        <span
          class="photobook-images-page__state-icon photobook-images-page__state-icon--error"
          aria-hidden="true"
        >
          <NuxtIcon name="solar:danger-circle-outline" :size="26" />
        </span>
        <h2 class="photobook-images-page__state-title">写真集加载失败</h2>
        <p class="photobook-images-page__state-text">{{ errorMessage || '请稍后重试。' }}</p>
        <div class="photobook-images-page__state-actions">
          <UButton label="返回列表" color="neutral" variant="outline" size="md" @click="goBack" />
          <UButton
            label="重试"
            color="primary"
            size="md"
            class="av-primary-button"
            @click="loadDetail"
          />
        </div>
      </div>

      <div v-else-if="photobook" class="photobook-images-page__body">
        <AvScrollbar
          class="photobook-images-page__scroll"
          tabindex="0"
          role="region"
          aria-label="写真集图片内容"
        >
          <div class="photobook-images-page__content">
            <PhotobookInfo :photobook="photobook" :actress-name="actressName" />
            <PhotobookImageUploader
              :key="photobook.id"
              :photobook-id="photobook.id"
              @uploaded="handleUploaded"
            />
            <PhotobookImageGallery v-if="uploadedImages.length > 0" :images="uploadedImages" />
          </div>
        </AvScrollbar>
      </div>
    </section>
  </main>
</template>

<style scoped lang="scss">
.photobook-images-page {
  --photobook-surface: #fff;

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
    background-color: var(--photobook-surface);
    box-shadow:
      0 1px 2px rgba(24, 24, 27, 0.04),
      0 18px 40px -32px rgba(24, 24, 27, 0.35);
  }

  &__body {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  &__scroll {
    height: 100%;
  }

  &__content {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 20px 24px 24px;
  }

  &__state {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 24px;
    text-align: center;
  }

  &__state-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    margin-bottom: 6px;
    border-radius: 999px;

    &--primary {
      background-color: color-mix(in srgb, var(--ui-primary) 12%, transparent);
      color: color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
    }

    &--error {
      background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
      color: var(--ui-error);
    }
  }

  &__state-title {
    margin: 0;
    color: var(--ui-text-highlighted);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
  }

  &__state-text {
    max-width: 360px;
    margin: 0;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.6;
  }

  &__state-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
  }

  &__spinner {
    color: var(--ui-text-muted);
    animation: photobook-images-spin 900ms linear infinite;
  }
}

.dark .photobook-images-page {
  --photobook-surface: #1e1e21;

  .photobook-images-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}

@keyframes photobook-images-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .photobook-images-page__spinner {
    animation: none;
  }
}
</style>
