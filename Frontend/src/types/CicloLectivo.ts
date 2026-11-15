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
