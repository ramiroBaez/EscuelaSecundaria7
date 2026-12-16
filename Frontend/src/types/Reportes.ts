import type { TipoCalificacion } from './PeriodoCarga';
import type { CicloLectivo } from './CicloLectivo';
import type { Nivel, Turno } from './Curso';

/** Nota de un período de carga: numérica, valorativa (TEA/TEP/TED) o calificación final de intensificación. */
export interface NotaDePeriodo {
  calificacion: number | string | null;
  inasistencias: number | null;
}

export interface FilaTotalizadora {
  inscripcionId: number;
  cursadaId: number;
  materia: string;
  tipo: string;
  estado: string;
  notaFinal: number | null;
  /** `true` si esta fila es una intensificación que se cursa en este curso. */
  intensificacion: boolean;
  inasistencias: number;
  /** Por id de período de carga. */
  notas: Record<number, NotaDePeriodo>;
}

export interface EstudianteTotalizadora {
  id: number;
  dni: number;
  apellido: string;
  nombre: string;
  estado: string;
  activo: boolean;
  filas: FilaTotalizadora[];
}

/** Respuesta de `GET /api/reportes/totalizadora/:cursoId`. */
export interface Totalizadora {
  curso: { id: number; nivel: Nivel; nombre: string; turno: Turno };
  cicloLectivo: CicloLectivo;
  periodos: { id: number; descripcion: string; tipo: TipoCalificacion; fechaIni: string; fechaFin: string }[];
  estudiantes: EstudianteTotalizadora[];
}

export interface EstudianteReporte {
  id: number;
  dni: number;
  apellido: string;
  nombre: string;
  folio: number;
  libro: number;
  estado: string;
  activo: boolean;
  fechaNacimiento: string;
  nacionalidad: string;
}

export interface MateriaBoletin {
  inscripcionId: number;
  materia: string;
  tipo: string;
  intensificacion: boolean;
  estado: string;
  notaFinal: number | null;
  inasistencias: number;
  notas: Record<number, NotaDePeriodo>;
}

/** Respuesta de `GET /api/reportes/boletin/:dni`. */
export interface Boletin {
  estudiante: EstudianteReporte;
  cicloLectivo: CicloLectivo;
  curso: { id: number; nivel: Nivel; nombre: string } | null;
  periodos: Totalizadora['periodos'];
  materias: MateriaBoletin[];
  asistencia: { faltasCompletas: number; mediasFaltas: number; justificadas: number };
}

/** Respuesta de `GET /api/reportes/certificado/:dni`. */
export interface DatosCertificado {
  estudiante: EstudianteReporte;
  cicloActual: CicloLectivo | null;
  curso: { id: number; nivel: Nivel; nombre: string } | null;
  esRegular: boolean;
  /** Egresado o matriculado en 6° año: lo calcula el back. */
  puedeAnalitico: boolean;
  materiasAprobadas: { materia: string; nivel: number; cicloLectivo: string; notaFinal: number | null }[];
  materiasPendientes: number;
  /** Un egresado puede adeudar materias (RN-06): lo calcula el back. */
  adeudaMaterias: boolean;
  fechaEmision: string;
}

/** Respuesta de `GET /api/reportes/metricas`. */
export interface Metricas {
  cicloLectivo: CicloLectivo;
  matriculaPorCurso: { cursoId: number; nivel: number; nombre: string; matriculados: number }[];
  totalMatriculados: number;
  aprobacionPorMateria: { materiaId: number; materia: string; nivel: number; inscriptos: number; aprobados: number; porcentaje: number }[];
  libres: number;
  inscripciones: number;
  inasistenciasPromedio: number;
}

export type TipoReporteEnviable = 'boletin' | 'regular' | 'analitico';
export type MotivoOmitido = 'NO_EMAIL' | 'INVALID_EMAIL' | 'SUPPRESSED' | 'INACTIVE';

/** Respuesta de `POST /api/reportes/envios`. */
export interface ResultadoEnvioReporte {
  queued: { contactId: number; nombre: string; email: string; jobId: number; repetido: boolean }[];
  skipped: { contactId: number; nombre: string; motivo: MotivoOmitido }[];
}
