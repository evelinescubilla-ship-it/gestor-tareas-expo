/** Límites del contrato del backend, medidos en bytes UTF-8 (no en caracteres). */
export const MAX_TITLE_BYTES = 200;
export const MAX_DESCRIPTION_BYTES = 10000;

/**
 * Cuenta los bytes UTF-8 de un texto.
 * Una tilde o un emoji ocupan más de un byte, por eso no alcanza con .length.
 */
export function utf8ByteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  // Respaldo por si el motor de JavaScript no trae TextEncoder.
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/**
 * Valida el título antes de enviarlo.
 * Devuelve un mensaje de error, o null si el título es válido.
 */
export function validateTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) {
    return 'Escribí un título para la tarea.';
  }
  if (utf8ByteLength(trimmed) > MAX_TITLE_BYTES) {
    return `El título admite hasta ${MAX_TITLE_BYTES} bytes UTF-8.`;
  }
  return null;
}

/** Valida la descripción opcional. Devuelve un mensaje de error o null. */
export function validateDescription(description: string): string | null {
  if (utf8ByteLength(description.trim()) > MAX_DESCRIPTION_BYTES) {
    return `La descripción admite hasta ${MAX_DESCRIPTION_BYTES} bytes UTF-8.`;
  }
  return null;
}
