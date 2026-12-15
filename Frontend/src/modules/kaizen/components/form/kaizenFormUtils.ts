export function formatSavedTimestamp(timestamp?: string | null): string | null {
  if (!timestamp) return null;
  try {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return timestamp;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return timestamp;
  }
}

export function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const [header, base64Data] = dataUrl.split(',');
    if (!base64Data) return null;
    const mimeMatch = header.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const binary = atob(base64Data);
    const arr = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
    const blob = new Blob([arr], { type: mime });
    const ext = mime.split('/')[1] || 'jpg';
    return new File([blob], `${filename}.${ext}`, { type: mime });
  } catch {
    return null;
  }
}
