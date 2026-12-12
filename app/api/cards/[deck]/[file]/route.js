import fs from 'node:fs/promises';
import path from 'node:path';
import { audioTypes, getDeck } from '../../../../../lib/decks';

export async function GET(request, { params }) {
  const { deck: deckName, file } = await params;
  const deck = getDeck(deckName, { includeCaptions: false });
  const files = deck?.cards.flatMap((card) => [card.url, ...card.audioUrls])
    .map((url) => url.slice(url.lastIndexOf('/') + 1));
  const allowedFile = files?.find((name) => decodeURIComponent(name) === file) ??
    files?.find((name) => name === file);
  if (!allowedFile) {
    return new Response('Not found', { status: 404 });
  }
  const filename = decodeURIComponent(allowedFile);
  const data = await fs.readFile(path.join(process.cwd(), 'assets', deck.name, filename));
  const ext = path.extname(filename).slice(1).toLowerCase();
  const audioType = Object.hasOwn(audioTypes, ext) ? audioTypes[ext] : null;
  const headers = {
    'Content-Type': audioType ?? `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    'Cache-Control': 'public, max-age=3600',
  };

  if (audioType) {
    headers['Accept-Ranges'] = 'bytes';
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '');
    if (range) {
      const [, first, last] = range;
      const start = first ? Number(first) : Math.max(0, data.length - Number(last));
      const end = first && last ? Math.min(Number(last), data.length - 1) : data.length - 1;
      if (start > end) {
        return new Response(null, {
          status: 416,
          headers: { ...headers, 'Content-Range': `bytes */${data.length}` },
        });
      }
      headers['Content-Range'] = `bytes ${start}-${end}/${data.length}`;
      headers['Content-Length'] = String(end - start + 1);
      return new Response(data.subarray(start, end + 1), { status: 206, headers });
    }
  }
  headers['Content-Length'] = String(data.length);
  return new Response(data, { headers });
}
