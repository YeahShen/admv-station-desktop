import { protocol } from 'electron';
import { Readable } from 'stream';
import fs from 'node:fs';

const MIME_MAP = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/x-m4v',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.ogv': 'video/ogg',
};

export function registerMediaProtocol() {
  protocol.handle('media', async (request) => {
    try {
      const url = new URL(request.url);
      const filePath = url.searchParams.get('path') || '';
      if (!filePath) return new Response('Missing path', { status: 400 });

      const stat = await fs.promises.stat(filePath);
      // @ts-ignore
      const mime = MIME_MAP[path.extname(filePath).toLowerCase()] || 'application/octet-stream';

      const baseHeaders = {
        'Content-Type': mime,
        'Access-Control-Allow-Origin': '*', // 关键：解除 canvas 污染
        'Accept-Ranges': 'bytes', // 关键：让 video 能 seek
      };

      // 处理 Range 请求（video seek 依赖它）
      const range = request.headers.get('range');
      if (range) {
        const m = /bytes=(\d*)-(\d*)/.exec(range);
        let start = m && m[1] ? parseInt(m[1], 10) : 0;
        let end = m && m[2] ? parseInt(m[2], 10) : stat.size - 1;
        if (isNaN(start)) start = 0;
        if (isNaN(end) || end >= stat.size) end = stat.size - 1;
        if (start > end) start = 0;

        const stream = fs.createReadStream(filePath, { start, end });
        return new Response(Readable.toWeb(stream), {
          status: 206,
          headers: {
            ...baseHeaders,
            'Content-Range': `bytes ${start}-${end}/${stat.size}`,
            'Content-Length': String(end - start + 1),
          },
        });
      }

      // 完整文件
      const stream = fs.createReadStream(filePath);
      return new Response(Readable.toWeb(stream), {
        status: 200,
        headers: {
          ...baseHeaders,
          'Content-Length': String(stat.size),
        },
      });
    } catch (err: any) {
      return new Response('Not found: ' + err.message, { status: 404 });
    }
  });
}
