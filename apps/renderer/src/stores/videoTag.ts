export const useVideoTagStore = defineStore('videoTagStore', () => {
  const tagList = ref<VideoTag[]>([]);

  return {
    tagList,
  };
});
