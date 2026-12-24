const MAX_POSTERS = 8;
const MAX_POSTER_BYTES = 5 * 1024 * 1024;

const posters = new Map<string, Uint8Array>();

export function setVideoPoster(filePath: string, data: Uint8Array): boolean {
  if (!filePath || data.byteLength <= 0 || data.byteLength > MAX_POSTER_BYTES) return false;

  if (!posters.has(filePath) && posters.size >= MAX_POSTERS) {
    const oldestKey = posters.keys().next().value;
    if (oldestKey) posters.delete(oldestKey);
  }

  posters.set(filePath, data);
  return true;
}

export function takeVideoPoster(filePath: string): Uint8Array | null {
  const poster = posters.get(filePath) ?? null;
  posters.delete(filePath);
  return poster;
}
