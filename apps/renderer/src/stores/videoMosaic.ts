export const useVideoMosaicStore = defineStore('videoMosaicStore', () => {
  const mosaicList = ref<VideoMosaicType[]>([]);

  return {
    mosaicList,
  };
});
