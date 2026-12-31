export const useVideoPublisherStore = defineStore('videoPublisherStore', () => {
  const publisherList = ref<VideoPublisher[]>([]);

  return {
    publisherList,
  };
});
