/**
 * General utility functions.
 */

import dayjs from 'dayjs';

/** Jackson may serialize LocalDateTime as ISO string, "yyyy-MM-dd HH:mm:ss", or [y,m,d,h,min,s]. */
export function formatDateTime(value?: string | number[] | null): string {
  if (value == null) return '-';
  if (Array.isArray(value)) {
    const [y, m, d, h = 0, min = 0, s = 0] = value;
    if (y == null || m == null || d == null) return '-';
    const djs = dayjs(new Date(y, m - 1, d, h, min, s));
    return djs.isValid() ? djs.format('YYYY-MM-DD HH:mm:ss') : '-';
  }
  if (typeof value === 'string') {
    const djs = dayjs(value);
    return djs.isValid() ? djs.format('YYYY-MM-DD HH:mm:ss') : '-';
  }
  return '-';
}

/**
 * Format file size (bytes) to human-readable string.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

/**
 * Truncates a string to a max length, appending '...' if truncated.
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
}

/**
 * Decodes a RFC 5987 encoded filename from a Content-Disposition header.
 * Example: filename*=UTF-8''%E6%8A%A5%E8%A1%A8.xlsx → 报表.xlsx
 */
export function decodeRfc5987Filename(contentDisposition: string): string {
  const rfc5987Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (rfc5987Match) {
    try {
      return decodeURIComponent(rfc5987Match[1]);
    } catch {
      // fall through to ASCII filename
    }
  }
  const asciiMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
  return asciiMatch ? asciiMatch[1] : 'download';
}

/**
 * Triggers a file download from a blob response.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
