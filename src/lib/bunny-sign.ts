import { createHash } from 'crypto';

export type SignOptions = {
  playbackBase: string; // e.g., https://vz-xxxx.b-cdn.net
  path: string; // e.g., /<GUID>/playlist.m3u8
  securityKey: string;
  expiresAt?: number; // unix seconds
  ip?: string;
};

function md5(input: string) {
  return createHash('md5').update(input).digest('hex');
}

export function signBunnyTokenUrl({ playbackBase, path, securityKey, expiresAt, ip }: SignOptions) {
  let base = playbackBase.replace(/\/+$/, '');
  if (!base.startsWith('http')) {
    base = `https://${base}`;
  }
  const p = path.startsWith('/') ? path : `/${path}`;
  const exp = expiresAt ?? Math.floor(Date.now() / 1000) + 600; // default 10 min
  const toSign = ip ? `${securityKey}${p}${exp}${ip}` : `${securityKey}${p}${exp}`;
  console.log('[Bunny Signing] String to sign:', toSign);
  const token = md5(toSign);
  const url = new URL(base + p);
  url.searchParams.set('token', token);
  url.searchParams.set('expires', String(exp));
  if (ip) url.searchParams.set('ip', ip);
  return url.toString();
}
