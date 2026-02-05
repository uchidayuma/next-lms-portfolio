# Video Delivery (Bunny Stream)

- Upload provider defaults to Bunny (set `UPLOAD_PROVIDER=mock` for local mock).
- After upload, the app returns a playback URL:
  - If `BUNNY_PLAYBACK_BASE` (or `BUNNY_CDN_URL`) is set, returns HLS URL: `{BASE}/{GUID}/playlist.m3u8`.
  - Else falls back to Bunny iframe embed URL.
- Large upload handling: admin clients first obtain a signed upload URL, push the raw file to Supabase Storage (`lesson-uploads` bucket), then the API streams the object to Bunny and deletes the temporary file.

## Env
- `BUNNY_STREAM_LIBRARY_ID` – Bunny Stream library id
- `BUNNY_STREAM_API_KEY` – API key
- `BUNNY_PLAYBACK_BASE` – e.g., `https://vz-<zone>.b-cdn.net` (recommended)
- `UPLOAD_PROVIDER` – `mock` for development
- `MOCK_HLS_URL` – test HLS URL for mock mode

## Notes
- HLS URLs may not be immediately playable until Bunny finishes processing.
- If signed playback is required, switch to signed URLs and token generation.
