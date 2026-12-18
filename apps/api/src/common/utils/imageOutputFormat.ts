export interface ImageOutputFormat {
  fileType: 'png' | 'jpeg' | 'webp' | 'gif' | 'svg';
  extension: string;
  contentType: string;
}

/** Preserve encoded output bytes (including GIF animation and SVG vectors). */
export function detectImageOutputFormat(buffer: Buffer): ImageOutputFormat {
  const header = buffer.toString('hex', 0, 4).toUpperCase();
  if (header.startsWith('FFD8FF')) return { fileType: 'jpeg', extension: '.jpg', contentType: 'image/jpeg' };
  if (header === '52494646' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { fileType: 'webp', extension: '.webp', contentType: 'image/webp' };
  }
  if (/^GIF8[79]a$/.test(buffer.toString('ascii', 0, 6))) {
    return { fileType: 'gif', extension: '.gif', contentType: 'image/gif' };
  }
  // Inspect only the prolog, without parsing XML or resolving a DTD/entity.
  const xml = buffer.toString('utf8', 0, 8192).replace(/^\uFEFF/, '').trimStart();
  const withoutProlog = xml.replace(/^(?:(?:<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE\s+svg(?:[^>\["']|"[^"]*"|'[^']*')*(?:\[[\s\S]*?\]\s*)?>)\s*)*/i, '');
  if (/^<svg(?:\s|>|\/)/i.test(withoutProlog)) {
    return { fileType: 'svg', extension: '.svg', contentType: 'image/svg+xml' };
  }
  return { fileType: 'png', extension: '.png', contentType: 'image/png' };
}
