import { extname } from 'node:path';

export function validateImage(slug, imageBytes) {
  if (typeof slug !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(png|jpe?g|webp|gif)$/i.test(slug)) {
    throw new Error('Invalid image filename');
  }

  if (!(imageBytes instanceof Uint8Array) || !imageBytes.length) throw new Error('Image data is required');

  const bytes = Buffer.from(imageBytes);
  const ext = extname(slug).toLowerCase();

  const valid = {
    '.png': bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    '.jpg': bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
    '.jpeg': bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
    '.gif': ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString()),
    '.webp': bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP'
  };

  // Signature validation, not full image decoding.
  if (!valid[ext]) throw new Error('Image content does not match its extension');

  return bytes;
}