const BASE = 'https://video.bunnycdn.com';

export async function bunnyCreateVideo(libraryId: string, apiKey: string, title: string) {
  const res = await fetch(`${BASE}/library/${libraryId}/videos`, {
    method: 'POST',
    headers: {
      'AccessKey': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
    // Bunny API requires standard fetch; Next.js route is server-side
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Bunny create video failed: ${res.status} ${text}`);
  }
  const data = await res.json();
  return data; // expects { guid, ... }
}

type UploadOptions = {
  contentType?: string;
  contentLength?: number;
};

export async function bunnyUploadVideo(
  libraryId: string,
  apiKey: string,
  guid: string,
  body: BodyInit,
  options: UploadOptions = {}
) {
  const headers: Record<string, string> = {
    AccessKey: apiKey,
    'Content-Type': options.contentType || 'application/octet-stream',
  };
  if (typeof options.contentLength === 'number' && Number.isFinite(options.contentLength)) {
    headers['Content-Length'] = String(Math.max(0, Math.floor(options.contentLength)));
  }
  const fetchOptions: RequestInit & { duplex?: 'half' } = {
    method: 'PUT',
    headers,
    body,
  };
  const isReadableStream =
    typeof ReadableStream !== 'undefined' && body instanceof ReadableStream;
  const isNodeStream = typeof (body as any)?.pipe === 'function';
  if (isReadableStream || isNodeStream) {
    fetchOptions.duplex = 'half';
  }
  const res = await fetch(`${BASE}/library/${libraryId}/videos/${guid}`, fetchOptions);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Bunny upload failed: ${res.status} ${text}`);
  }
  return true;
}

export function bunnyEmbedUrl(libraryId: string, guid: string) {
  return `https://iframe.mediadelivery.net/embed/${libraryId}/${guid}`;
}


export function bunnyHlsUrl(playbackBase: string, guid: string) {
  const base = playbackBase.replace(/\/+$/, '');
  return `${base}/${guid}/playlist.m3u8`;
}
