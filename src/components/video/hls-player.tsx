'use client';

import React from 'react';

export type HlsPlayerProps = React.VideoHTMLAttributes<HTMLVideoElement> & {
  src: string;
  // Called when a fatal network error occurs (e.g., expired token).
  // Should return a refreshed URL or null if not recoverable.
  onRefreshSource?: () => Promise<string | null>;
};

export default function HlsPlayer({ src, onRefreshSource, ...props }: HlsPlayerProps) {
  const ref = React.useRef<HTMLVideoElement | null>(null);
  const [currentSrc, setCurrentSrc] = React.useState<string>(src);
  const currentSrcRef = React.useRef(currentSrc);

  React.useEffect(() => {
    currentSrcRef.current = currentSrc;
  }, [currentSrc]);

  React.useEffect(() => {
    const video = ref.current;
    if (!video) return;

    // If native HLS is supported (Safari), just set src
    const canPlayNatively = video.canPlayType('application/vnd.apple.mpegurl');
    if (canPlayNatively && video) {
      video.src = src;
      setCurrentSrc(src);
      return;
    }

    let hls: any;
    async function setup() {
      const mod = await import('hls.js');
      const Hls = mod.default;
      if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true });
        hls.loadSource(src);
        if (video) {
          hls.attachMedia(video);
        }

        hls.on(Hls.Events.ERROR, async (_evt: any, data: any) => {
          // Attempt to recover on fatal network errors (e.g., 401/403 on signed URLs)
          if (data?.fatal && data?.type == 'networkError' && onRefreshSource) {
            try {
              const next = await onRefreshSource();
              if (next && next !== currentSrcRef.current) {
                setCurrentSrc(next);
                hls.loadSource(next);
              }
            } catch {
              /* ignore */
            }
          }
        });
      } else if (video) {
        // Fallback to direct src (may work if non-HLS)
        video.src = src;
      }
    }
    setup();

    return () => {
      if (hls) {
        try { hls.destroy(); } catch {}
      }
    };
  }, [src, onRefreshSource]);

  return (
    <video ref={ref} controls playsInline disableRemotePlayback {...props} />
  );
}
