/**
 * Genera un slug a partir de un string
 * @param text - El texto a convertir en slug
 * @returns El slug generado
 */
export function generateSlug(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    // Reemplaza espacios y guiones múltiples por un solo guion
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    // Elimina caracteres especiales, mantiene letras, números y guiones
    .replace(/[^\w\-]+/g, "")
    // Elimina guiones al inicio y final
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

/**
 * Genera un slug único agregando un número al final si es necesario
 * @param baseSlug - El slug base
 * @param existingSlugs - Array de slugs existentes
 * @returns Un slug único
 */
export function generateUniqueSlug(
  baseSlug: string,
  existingSlugs: string[]
): string {
  let slug = baseSlug;
  let counter = 1;

  while (existingSlugs.includes(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

