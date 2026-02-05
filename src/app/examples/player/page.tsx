'use client';

import { useState } from 'react';
import HlsPlayer from '@/components/video/hls-player';
import { Input } from '@/components/ui/input';
import FormRow from '@/components/ui/form-row';

export default function PlayerExamplePage() {
  const [url, setUrl] = useState('');

  return (
    <section className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">HLS プレーヤー例</h1>
      <FormRow id="src" label="HLS の URL（.m3u8）">
        <Input id="src" placeholder="https://.../index.m3u8" value={url} onChange={(e)=>setUrl(e.target.value)} />
      </FormRow>
      {url ? (
        <div className="aspect-video w-full rounded overflow-hidden bg-black/80">
          <HlsPlayer src={url} className="h-full w-full" />
        </div>
      ) : (
        <p className="text-sm text-foreground/70">プレビューするには .m3u8 の URL を入力してください。</p>
      )}
    </section>
  );
}
