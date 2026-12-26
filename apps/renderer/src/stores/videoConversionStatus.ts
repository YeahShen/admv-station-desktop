type StatusMsg = {
  status: string;
  progress: number;
  videoType: 'movie' | 'vlog' | 'episode';
  id: string;
};

export const useVideoConversionStatusStore = defineStore('videoConversionStatusStore', () => {
  const conversionProgressMap = new Map<string, number>();

  function listen() {
    window.electronAPI.on('video-conversion-status', function (msg: StatusMsg) {
      conversionProgressMap.set(`${msg.videoType}:${msg.id}`, msg.progress);
    });
  }

  return {
    conversionProgressMap,
    listen,
  };
});
