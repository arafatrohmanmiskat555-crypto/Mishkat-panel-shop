import {
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';
import { storage } from '../firebase';

/** Maximum direct upload file size: 3 GB (via Firebase Cloud Storage resumable upload). */
export const MAX_SETUP_FILE_BYTES = 3 * 1024 * 1024 * 1024;

export interface UploadProgressInfo {
  percent: number;
  bytesTransferred: number;
  totalBytes: number;
}

export interface UploadedSetupFile {
  downloadUrl: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes: number;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${bytes} B`;
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._-]+/g, '_');
  return cleaned.slice(-90) || 'setup-file.apk';
}

export function extractStorageError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
  const message = err instanceof Error ? err.message : String(err);

  switch (code) {
    case 'storage/canceled':
      return 'Upload cancelled.';
    case 'storage/unauthorized':
      return 'Storage permission denied. Make sure you are signed in as Admin and storage.rules is published in Firebase Console → Storage → Rules.';
    case 'storage/bucket-not-found':
    case 'storage/project-not-found':
      return 'Firebase Storage bucket not enabled yet. Open Firebase Console (mishkat-panel) → Build → Storage → Get Started (Blaze plan is required for large files up to 3 GB).';
    case 'storage/quota-exceeded':
      return 'Firebase Storage quota exceeded. Upgrade/check billing in Firebase Console.';
    case 'storage/retry-limit-exceeded':
      return 'Network timeout while uploading. Check your internet connection and try again.';
    default:
      return message || 'File upload failed.';
  }
}

/**
 * Starts a resumable upload to Firebase Cloud Storage so APKs/ZIPs up to 3 GB
 * can be uploaded directly without hitting Firestore's 1 MB document limit.
 */
export function startSetupFileUpload(params: {
  file: File;
  panelId?: string | null;
  onProgress: (info: UploadProgressInfo) => void;
}): { task: UploadTask; promise: Promise<UploadedSetupFile> } {
  const { file, panelId, onProgress } = params;
  const folder = panelId ? panelId.replace(/[^a-zA-Z0-9_-]/g, '') : 'draft';
  const safeName = sanitizeFileName(file.name);
  const storagePath = `setup-files/${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  const task = uploadBytesResumable(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
    contentDisposition: `attachment; filename="${safeName}"`,
  });

  const promise = new Promise<UploadedSetupFile>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        const total = snapshot.totalBytes || file.size || 1;
        const pct = Math.min(100, Math.round((snapshot.bytesTransferred / total) * 100));
        onProgress({
          percent: pct,
          bytesTransferred: snapshot.bytesTransferred,
          totalBytes: total,
        });
      },
      (error) => {
        reject(new Error(extractStorageError(error)));
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          resolve({
            downloadUrl,
            storagePath,
            fileName: file.name,
            fileSizeBytes: file.size,
          });
        } catch (err) {
          reject(new Error(extractStorageError(err)));
        }
      },
    );
  });

  return { task, promise };
}
