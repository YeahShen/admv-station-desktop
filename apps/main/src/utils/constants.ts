export const HOME_WINDOW_BASE_SIZE = {
  width: 1380,
  height: 858,
};

export const BASE_URL_PATH = `http://localhost:${PORT}/`;

const configuredUploadChunkSize = Number(FILE_UPLOAD_CHUNK_SIZE);

export const UPLOAD_CHUNK_SIZE =
  Number.isInteger(configuredUploadChunkSize) && configuredUploadChunkSize > 0
    ? configuredUploadChunkSize
    : 1024;
