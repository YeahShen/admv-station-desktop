type Scraper = {
  name: string;
  icon: string;
  url: string;
  argKey: string;
};

type Result = {
  title: string;
  description: string;
  cover: Blob;
  language: string;
  country: string;
  rating: number;
  serialNumber: string;
  mosaicType: string;
  publisher: string;
  releaseAt: string;
  tags: string[];
  actress: string[];
};

export function useVideoScraper(key: Ref<string>) {
  const scraper: Scraper[] = [];
  const results = ref<{ scraper: Scraper; result: Result }[]>();
  const loading = ref(false);

  const videoPublisherStore = useVideoPublisherStore();

  async function scrap(key: string) {
    loading.value = true;
    Promise.allSettled(
      scraper.map(async (scraperEntity) => {
        const res = await fetch(scraperEntity.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ [scraperEntity.argKey]: key }),
        });

        const data = (await res.json()) as Result;

        const publisher = videoPublisherStore.publisherList.find(
          (item) => item.name === data.publisher,
        );
      }),
    ).then(() => {
      loading.value = false;
    });
  }

  return {
    results,
    loading,
  };
}
