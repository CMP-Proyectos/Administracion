import { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from './supabase';

const BUCKET_NAME = 'user-assets';

export function sanitizeFolderSegment(value: string, fallback = 'General'): string {
  const cleaned = (value || fallback)
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return cleaned || fallback;
}

export function sanitizeFileName(fileName: string, fallback = 'archivo'): string {
  const cleaned = (fileName || fallback)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned || fallback;
}

export function getFileExtension(fileName: string, defaultExt = 'jpg'): string {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts.pop() || defaultExt : defaultExt;
}

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic', 'heif']);

// Verifica que el archivo seleccionado sea una imagen válida por tipo MIME o extensión
export function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) {
    return true;
  }
  const ext = getFileExtension(file.name, '').toLowerCase();
  return IMAGE_EXTENSIONS.has(ext);
}

// Agrega el parámetro download a URLs públicas de Supabase Storage para forzar descarga directa
export function getUserAssetsDownloadUrl(fileUrl: string | null | undefined): string {
  if (!fileUrl) return '';
  if (fileUrl.includes('download=')) return fileUrl;
  const separator = fileUrl.includes('?') ? '&' : '?';
  return `${fileUrl}${separator}download=`;
}

export async function uploadToUserAssets(
  filePath: string,
  fileBody: File | Buffer | Blob,
  options?: {
    contentType?: string;
    upsert?: boolean;
    client?: SupabaseClient;
  }
): Promise<string> {
  const db = options?.client || supabase;
  const { error: uploadError } = await db.storage
    .from(BUCKET_NAME)
    .upload(filePath, fileBody, {
      cacheControl: '3600',
      upsert: options?.upsert ?? true,
      ...(options?.contentType ? { contentType: options.contentType } : {})
    });

  if (uploadError) {
    throw new Error(`Error al subir archivo a Storage: ${uploadError.message}`);
  }

  const { data } = db.storage.from(BUCKET_NAME).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function removeFromUserAssetsByUrl(
  fileUrl: string | null | undefined,
  client?: SupabaseClient
): Promise<void> {
  if (!fileUrl || !fileUrl.includes(`/${BUCKET_NAME}/`)) return;
  try {
    const db = client || supabase;
    const parts = fileUrl.split(`/${BUCKET_NAME}/`);
    if (parts.length > 1) {
      const storagePath = decodeURIComponent(parts[1]);
      await db.storage.from(BUCKET_NAME).remove([storagePath]);
    }
  } catch (err) {
    console.warn('No se pudo eliminar el archivo previo del bucket:', err);
  }
}

