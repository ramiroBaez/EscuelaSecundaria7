import type { Alcance } from "../../services/alcance.service";
import type { UsuarioAutenticado } from "../../types/auth.types";

/**
 * Descripción de una planilla, independiente de la librería de Excel y de Express: cada
 * exportador arma un `Libro` y `construirLibro` lo convierte en el `.xlsx`.
 */

export type TipoColumna =
  | "texto"
  /** DNI, CUIL, teléfonos: siempre como texto, para no perder ceros. */
  | "codigo"
  /** `YYYY-MM-DD`. */
  | "fecha"
  /** También admite texto (notas como "TEP"). */
  | "numero"
  /** Fracción: 0,85 se muestra como 85 %. */
  | "porcentaje";

export type ValorCelda = string | number | null;

export interface Columna {
  titulo: string;
  tipo: TipoColumna;
  /** Columnas contiguas con el mismo grupo comparten un encabezado superior. */
  grupo?: string;
  /** Fórmula de la fila de totales. `distintos` cuenta valores sin repetir. */
  total?: "contar" | "distintos" | "sumar" | "promediar";
  /** La celda es una fórmula: columna[numerador] / columna[denominador] de la misma fila. */
  cociente?: [numerador: number, denominador: number];
}

export interface Hoja {
  nombre: string;
  titulo: string;
  /** Líneas bajo el título: curso, ciclo, filtros activos. */
  contexto: string[];
  columnas: Columna[];
  filas: ValorCelda[][];
  /** Líneas debajo de la tabla. */
  notas?: string[];
}

export interface Libro {
  nombreArchivo: string;
  emitidoPor: string;
  emitidoEn: Date;
  hojas: Hoja[];
}

export interface ContextoExportacion {
  usuario: UsuarioAutenticado;
  alcance: Alcance;
  fecha: Date;
}

export type Exportador<Filtros> = (filtros: Filtros, contexto: ContextoExportacion) => Promise<Libro>;
