import { createServiceClient } from './supabase';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const DOCUMENT_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

type ServiceClient = ReturnType<typeof createServiceClient>;

export async function uploadPublicFile(
  supabase: ServiceClient,
  bucket: string,
  path: string,
  file: File,
  allowedTypes: string[] = IMAGE_MIME_TYPES
): Promise<string> {
  if (file.size === 0) {
    throw new Error('Uploaded file cannot be empty.');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File ${file.name} exceeds the 5MB size limit.`);
  }
  if (!allowedTypes.includes(file.type)) {
    throw new Error(`File type ${file.type || 'unknown'} is not allowed.`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);

  const { data, error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType: file.type,
    upsert: true,
  });

  let finalPath = path;

  if (error) {
    if (error.message.includes('Bucket not found') || error.message.includes('not found')) {
      await supabase.storage.createBucket(bucket, { public: true });
      const retry = await supabase.storage.from(bucket).upload(path, buffer, {
        contentType: file.type,
        upsert: true,
      });
      if (retry.error) {
        throw new Error(`Failed to upload file after creating bucket: ${retry.error.message}`);
      }
      finalPath = retry.data?.path || path;
    } else {
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  } else if (data) {
    finalPath = data.path;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(finalPath);
  return publicUrl;
}
