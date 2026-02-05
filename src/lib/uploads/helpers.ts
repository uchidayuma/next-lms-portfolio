export const SERVER_UPLOAD_BUCKET =
  process.env.SUPABASE_VIDEO_UPLOAD_BUCKET || process.env.NEXT_PUBLIC_SUPABASE_VIDEO_BUCKET || 'lesson-uploads';

export function sanitizeUploadFilename(name: string) {
  return name.replace(/[^\w.\-]+/g, '_');
}

export function generateTempUploadPath(fileName: string) {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  return `raw/${timestamp}-${randomSuffix}-${sanitizeUploadFilename(fileName)}`;
}
