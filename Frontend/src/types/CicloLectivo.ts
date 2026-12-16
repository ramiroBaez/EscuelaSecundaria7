import { hoyISO } from '../constants/fechas';

export interface CicloLectivo {
  id: number;
  fechaIni: string;
  fechaFin: string;
  /** El ciclo lectivo en curso: a lo sumo uno lo es (lo garantiza el backend). */
  actual: boolean;
}

export const nombreCicloLectivo = (ciclo: Pick<CicloLectivo, 'fechaIni' | 'fechaFin'>): string => {
  const anioIni = ciclo.fechaIni.slice(0, 4);
  const anioFin = ciclo.fechaFin.slice(0, 4);
  return anioIni === anioFin ? anioIni : `${anioIni}-${anioFin}`;
};

/**
 * El ciclo lectivo actual: el marcado como `actual` o, si ninguno lo está, el que contiene la
 * fecha de hoy. Si tampoco hay uno que contenga hoy, no hay ciclo actual (`undefined`).
 */
export const cicloLectivoActual = (ciclos: CicloLectivo[]): CicloLectivo | undefined => {
  const hoy = hoyISO();
  return (
    ciclos.find(ciclo => ciclo.actual) ??
    ciclos.find(ciclo => ciclo.fechaIni <= hoy && hoy <= ciclo.fechaFin)
  );
};

/** Los ciclos que empiezan antes de `fechaIni` (todos si todavía no se cargó), del más nuevo al más viejo. */
export const ciclosAnteriores = (ciclos: CicloLectivo[], fechaIni: string): CicloLectivo[] =>
  ciclos
    .filter(ciclo => !fechaIni || ciclo.fechaIni < fechaIni)
    .sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));

/** El ciclo del que se copiarían las cursadas: el elegido, si sigue siendo anterior, o el más nuevo. */
export const cicloOrigenElegido = (ciclos: CicloLectivo[], fechaIni: string, elegidoId: string) => {
  const anteriores = ciclosAnteriores(ciclos, fechaIni);
  return anteriores.find(ciclo => String(ciclo.id) === elegidoId) ?? anteriores[0];
};

/** Lo que informa el backend al crear un ciclo copiando las cursadas de otro. */
export interface Clonacion {
  cicloOrigenId: number;
  cursadasCreadas: number;
  horariosCreados: number;
  omitidas: { curso: string; materia: string; motivo: string }[];
}
