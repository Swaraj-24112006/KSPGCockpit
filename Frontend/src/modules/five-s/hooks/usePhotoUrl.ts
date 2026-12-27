import { useEffect, useState } from 'react';
import { fiveSApi } from '../api/fiveSApi';

const blobUrlCache = new Map<string, string>();
const inflightRequests = new Map<string, Promise<string>>();

export async function resolvePhotoObjectUrl(photoId: string): Promise<string> {
  const cached = blobUrlCache.get(photoId);
  if (cached) return cached;

  const existingPromise = inflightRequests.get(photoId);
  if (existingPromise) return existingPromise;

  const promise = fiveSApi
    .fetchPhotoBlob(photoId)
    .then((blob) => {
      const url = URL.createObjectURL(blob);
      blobUrlCache.set(photoId, url);
      return url;
    })
    .finally(() => {
      inflightRequests.delete(photoId);
    });

  inflightRequests.set(photoId, promise);
  return promise;
}

export function usePhotoUrl(photoId: string | null | undefined): {
  url: string | null;
  loading: boolean;
  error: boolean;
} {
  const [url, setUrl] = useState<string | null>(() => (photoId ? blobUrlCache.get(photoId) ?? null : null));
  const [loading, setLoading] = useState<boolean>(Boolean(photoId && !blobUrlCache.has(photoId)));
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    if (!photoId) {
      setUrl(null);
      setLoading(false);
      setError(false);
      return;
    }
    const cached = blobUrlCache.get(photoId);
    if (cached) {
      setUrl(cached);
      setLoading(false);
      setError(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(false);
    resolvePhotoObjectUrl(photoId)
      .then((resolved) => {
        if (active) {
          setUrl(resolved);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [photoId]);

  return { url, loading, error };
}
