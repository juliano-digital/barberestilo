/**
 * Only accept a verified, HTTPS-hosted Banuba embed URL. This value is public
 * because Vite's VITE_* variables are bundled into the browser application.
 */
export function getBanubaHairstyleEmbedUrl(value: string | undefined): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}
