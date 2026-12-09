import type { Attachment } from '../types';

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const BINARY_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.readAsDataURL(file);
  });
}

export async function readAttachment(file: File): Promise<Attachment> {
  if (file.size > MAX_FILE_BYTES) throw new Error('That file is over 5 MB. Try a smaller one.');
  if (file.type.startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name)) {
    return { name: file.name, mimeType: 'text/plain', text: (await file.text()).slice(0, 40000) };
  }
  if (BINARY_TYPES.includes(file.type)) {
    return { name: file.name, mimeType: file.type, data: await toBase64(file) };
  }
  throw new Error('Supported files: PDF, PNG, JPG, WebP, TXT and MD.');
}
