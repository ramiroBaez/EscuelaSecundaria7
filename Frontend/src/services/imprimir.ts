/**
 * Abre el diálogo de impresión con un título descriptivo. Los navegadores sugieren como nombre del
 * PDF el `document.title`, así que se lo cambia mientras dura la impresión (p. ej. "Boletín 2026 -
 * Ramos Carolina - DNI 43935217") y después se restaura el original.
 */
export function imprimirConTitulo(titulo: string): void {
  const tituloOriginal = document.title;
  // Sin caracteres que los sistemas de archivos no admiten en un nombre.
  document.title = titulo.replace(/[\:*?\"<>|/]/g, '').replace(/\s+/g, ' ').trim();

  const restaurar = () => {
    document.title = tituloOriginal;
    window.removeEventListener('afterprint', restaurar);
  };
  window.addEventListener('afterprint', restaurar);

  window.print();
}
