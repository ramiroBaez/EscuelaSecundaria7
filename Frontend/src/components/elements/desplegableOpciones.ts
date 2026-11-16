import type { OpcionConLabel } from '../../types/OpcionConLabel';

/** Opción de un `Desplegable`: `valor` viaja como string, `etiqueta` es lo que se ve. */
export interface OpcionDesplegable {
  valor: string;
  etiqueta: string;
  /** Texto chico a la derecha de la etiqueta (ej. "(2 disponibles)"). */
  detalle?: string;
  deshabilitada?: boolean;
}

/** Adapta las `OpcionConLabel` (id + label) que ya usan los modales. */
export const opcionesDeLabel = (opciones: OpcionConLabel[]): OpcionDesplegable[] =>
  opciones.map(o => ({ valor: String(o.id), etiqueta: o.label }));
