import { extension, filesProblem, uploads } from '../src/lib/application.ts';

// The start of a file says what it really is, whatever its name says.
const inside: Record<string, (text: string) => boolean> = {
  pdf: (text) => text.slice(0, 1024).includes('%PDF-'),
  png: (text) => text.startsWith('PNG\r\n', 1),
  jpg: (text) => text.startsWith('ÿØÿ'),
  // A Word file is a zip, which has the names of its parts as plain text. Macros don't belong in a .docx.
  docx: (text) => text.startsWith('PK\x03\x04') && text.includes('[Content_Types].xml') && text.includes('word/') && !text.includes('vbaProject'),
};
inside.jpeg = inside.jpg;

/** The files of an application, ready for Discord, or null when one of them isn't allowed. They come from strangers, so nothing they say is trusted. */
export async function readFiles(sent: unknown): Promise<File[] | null> {
  if (sent === undefined) return [];
  if (!Array.isArray(sent) || !sent.every((file) => file instanceof File) || filesProblem(sent)) return null;
  const files = await Promise.all((sent as File[]).map(async (file) => {
    const kind = extension(file.name), bytes = await file.arrayBuffer();
    // Without characters that can hide or turn around a part of the name
    const name = file.name.slice(0, -kind.length - 1).replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 80);
    return inside[kind](new TextDecoder('latin1').decode(bytes)) && new File([bytes], `${name}.${kind}`, { type: uploads.types[kind] });
  }));
  return files.every((file) => file !== false) ? files : null;
}
