/** Conversión de valores a celdas: tipos nativos y protección contra inyección de fórmulas. */

const INICIO_DE_FORMULA = /^[=+\-@\t\r]/;
/** Un teléfono con prefijo internacional: solo dígitos y separadores, no puede ejecutar nada. */
const TELEFONO_INTERNACIONAL = /^\+[\d ()-]+$/;

export function neutralizarFormula(texto: string): string {
  return INICIO_DE_FORMULA.test(texto) && !TELEFONO_INTERNACIONAL.test(texto) ? `'${texto}` : texto;
}

/** Excel guarda la fecha sin zona: se arma en UTC para que no se corra un día. */
export function fechaExcel(iso: string): Date | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return partes ? new Date(Date.UTC(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]))) : null;
}

/** Nombre de archivo sin caracteres problemáticos (conserva tildes y eñes). */
export function nombreDeArchivo(...partes: string[]): string {
  const limpio = partes.join(" ").replace(/[^\p{L}\p{N} -]/gu, "").trim().replace(/\s+/g, "-");
  return `${limpio}.xlsx`;
}
