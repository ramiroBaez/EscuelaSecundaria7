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
 * El ciclo lectivo actual: el marcado como `actual`. Si ninguno lo está, el de fecha de
 * inicio más reciente.
 */
export const cicloLectivoActual = (ciclos: CicloLectivo[]): CicloLectivo | undefined =>
  ciclos.find(ciclo => ciclo.actual) ??
  ciclos.reduce<CicloLectivo | undefined>(
    (actual, ciclo) => (!actual || ciclo.fechaIni > actual.fechaIni ? ciclo : actual),
    undefined
  );
