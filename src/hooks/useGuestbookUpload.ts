// Guest-side guestbook upload hook — register → tus resumable upload → finalize
import { useCallback, useRef, useState } from 'react';
import * as tus from 'tus-js-client';
import { resumableUploadEndpoint } from '@/lib/resumableUploadEndpoint';
import { guestMediaRpcRetry } from '@/lib/guestMediaRpcRetry';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from '@/integrations/supabase/client';

export interface GuestbookUploadOptions {
  token: string;
  kind: 'video' | 'audio';
  mime: string;
  durationSec: number;
  uploaderName: string;
  message?: string;
  filename: string;
}

export interface GuestbookUploadResult {
  itemId: string;
  deleteToken: string;
}

export function useGuestbookUpload() {
  const busy = useRef(false);
  const reservations = useRef(new WeakMap<Blob, Map<string, {
    row: { item_id: string; storage_path: string; upload_token: string };
    transferred: boolean;
    done: boolean;
  }>>());
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Returns the item id and its one-submission deletion secret, or null on failure. */
  const upload = useCallback(async (blob: Blob, opts: GuestbookUploadOptions): Promise<GuestbookUploadResult | null> => {
    if (busy.current) return null;
    busy.current = true;
    setUploading(true);
    setError(null);
    setProgress(0);
    try {
      const scope = JSON.stringify([opts.token, opts.kind, opts.mime, opts.durationSec, opts.uploaderName, opts.message]);
      let scopes = reservations.current.get(blob);
      if (!scopes) { scopes = new Map(); reservations.current.set(blob, scopes); }
      let checkpoint = scopes.get(scope);
      if (!checkpoint) {
        const { data, error: regErr } = await (supabase as any).rpc('register_event_guestbook_upload', {
          _token: opts.token,
          _kind: opts.kind,
          _mime_type: opts.mime,
          _byte_size: blob.size,
          _duration_sec: opts.durationSec,
          _uploader_name: opts.uploaderName || null,
          _message: opts.message || null,
          _filename: opts.filename,
        });
        if (regErr) throw new Error(regErr.message || 'Could not register recording');
        const row = Array.isArray(data) ? data[0] : data;
        if (!row?.item_id) throw new Error('Could not register recording');
        checkpoint = { row, transferred: false, done: false };
        scopes.set(scope, checkpoint);
      }

      const { item_id, storage_path, upload_token } = checkpoint.row;

      if (!checkpoint.transferred) {
        const file = new File([blob], opts.filename, { type: opts.mime });
        await new Promise<void>((resolve, reject) => {
          const up = new tus.Upload(file, {
            endpoint: resumableUploadEndpoint(SUPABASE_URL),
            retryDelays: [0, 1000, 3000, 5000],
            headers: {
              apikey: SUPABASE_PUBLISHABLE_KEY,
              'x-upsert': 'false',
            },
            uploadDataDuringCreation: true,
            removeFingerprintOnSuccess: true,
            metadata: {
              bucketName: 'event-media',
              objectName: storage_path,
              contentType: opts.mime,
              cacheControl: '3600',
            },
            chunkSize: 6 * 1024 * 1024,
            fingerprint: async () => `guestbook:${storage_path}`,
            onBeforeRequest: async request => {
              const { data, error } = await supabase.auth.getSession();
              if (error) throw error;
              request.setHeader('authorization', `Bearer ${data?.session?.access_token ?? SUPABASE_PUBLISHABLE_KEY}`);
            },
            onError: (err) => reject(err),
            onProgress: (sent, total) => setProgress(Math.round((sent / total) * 100)),
            onSuccess: () => resolve(),
          });
          up.findPreviousUploads().then(prev => {
            if (prev.length > 0) up.resumeFromPreviousUpload(prev[0]);
            up.start();
          }).catch(() => up.start());
        });
        checkpoint.transferred = true;
      }

      if (!checkpoint.done) {
        const { data: okData, error: finErr } = await guestMediaRpcRetry<any>(() => (supabase as any).rpc('finalize_event_media_upload', {
          _item_id: item_id,
          _upload_token: upload_token,
        }));
        if (finErr || !okData) {
          // A missing response can follow a committed save. Preserve the reservation.
          throw new Error('Could not finalize recording');
      }
      checkpoint.done = true;
      }
      setUploading(false);
      setProgress(100);
      return { itemId: item_id, deleteToken: upload_token };
    } catch (e: any) {
      setError(e?.message || 'Upload failed');
      setUploading(false);
      return null;
    } finally {
      busy.current = false;
    }
  }, []);

  const reset = useCallback(() => { setProgress(0); setError(null); }, []);

  return { upload, progress, uploading, error, reset };
}
