/**
 * Cloudinary delivery URLs.
 *
 * Product photos are uploaded at full resolution (up to 10 MB), and
 * `next.config.ts` runs with `images.unoptimized`, so the browser would
 * otherwise download the original upload. Cloudinary's own delivery
 * transformations do the resizing instead: `f_auto` negotiates AVIF/WebP,
 * `q_auto` picks a sensible quality, and `c_limit` caps the width without
 * ever upscaling a smaller source.
 *
 * The helper is deliberately conservative: anything that is not a Cloudinary
 * upload URL, or that already carries a transformation, is returned unchanged.
 */
const UPLOAD_MARKER = "/image/upload/";

export function cloudinaryImageUrl(
  url: string | null | undefined,
  width: number
): string | null {
  if (!url) return null;

  if (!url.startsWith("https://res.cloudinary.com/")) return url;

  const markerIndex = url.indexOf(UPLOAD_MARKER);
  if (markerIndex === -1) return url;

  const afterMarker = url.slice(markerIndex + UPLOAD_MARKER.length);
  const [firstSegment] = afterMarker.split("/");

  // A version segment (v1234...) means the URL has no transformation yet.
  // Anything else that looks like a transformation (f_auto, w_800, ...) is
  // already optimised and must not be nested.
  const hasVersion = /^v\d+$/.test(firstSegment);
  const looksTransformed = /(^|,)[a-z]{1,3}_/i.test(firstSegment);

  if (!hasVersion && looksTransformed) return url;

  const prefix = url.slice(0, markerIndex + UPLOAD_MARKER.length);
  const safeWidth = Math.max(1, Math.round(width));

  return `${prefix}f_auto,q_auto,c_limit,w_${safeWidth}/${afterMarker}`;
}
