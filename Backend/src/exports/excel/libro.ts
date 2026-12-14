import { SolicitudInvalidaError } from "../../errors/app.error";
import { fechaLocalISO } from "../../reportes/pdf/comun";
import { nombreDeArchivo } from "./celdas";
import type { ContextoExportacion, Hoja, Libro } from "./tipos";

/** Tope defensivo: la escuela está muy por debajo. */
export const MAXIMO_DE_FILAS = 10_000;

/** El libro con quién y cuándo lo emitió; el nombre del archivo lleva la fecha. */
export function armarLibro({ usuario, fecha }: ContextoExportacion, nombre: string[], hojas: Hoja[]): Libro {
  if (hojas.some((hoja) => hoja.filas.length > MAXIMO_DE_FILAS)) {
    throw new SolicitudInvalidaError(`La planilla supera las ${MAXIMO_DE_FILAS} filas: acotá los filtros`);
  }
  return {
    nombreArchivo: nombreDeArchivo(...nombre, fechaLocalISO(fecha)),
    emitidoPor: `${usuario.nombre} ${usuario.apellido}`,
    emitidoEn: fecha,
    hojas,
  };
}

/** Igual que la búsqueda de las pantallas: sin mayúsculas, acentos ni símbolos. */
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

export const coincide = (persona: { apellido: string; nombre: string }, q = "") =>
  normalizar(`${persona.apellido} ${persona.nombre}`).includes(normalizar(q));

export const porNombre = (a: { apellido: string; nombre: string }, b: { apellido: string; nombre: string }) =>
  a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre);

/** La línea de filtros del encabezado; vacía si no hay ninguno. */
export function describirFiltros(filtros: Record<string, string | undefined>): string[] {
  const activos = Object.entries(filtros).filter(([, valor]) => valor);
  return activos.length ? [`Filtros: ${activos.map(([clave, valor]) => `${clave}: ${valor}`).join(" · ")}`] : [];
}
