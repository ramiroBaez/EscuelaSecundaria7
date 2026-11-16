/**
 * Reglas académicas del Documento de Reglas de Negocio (RN-xx), en un solo lugar.
 * Los services las importan de acá: no se repiten números mágicos.
 */

/** RN-11: por debajo de este % de asistencia, la inscripción pasa a Libre. */
export const UMBRAL_ASISTENCIA = 75;

/** RN-05: nota mínima para aprobar una materia. */
export const NOTA_APROBACION = 7;

/** RN-13: nota mínima para aprobar una materia en la instancia de intensificación. */
export const NOTA_APROBACION_INTENSIFICA = 4;

/** Nota mínima que aprueba una materia adeudada en una mesa de examen. */
export const NOTA_APROBACION_MESA = 4;

/** La nota final se carga en esta escala. */
export const NOTA_MINIMA = 1;
export const NOTA_MAXIMA = 10;

/** RN-15: más faltas institucionales que estas en el ciclo actual dejan al estudiante Libre. */
export const LIMITE_FALTAS_INSTITUCIONALES = 28;

/** RN-02: máximo de inscripciones de un estudiante por ciclo lectivo. */
export const MAXIMO_INSCRIPCIONES_POR_CICLO = 12;

/** RN-01: máximo de intensificaciones de un estudiante por ciclo lectivo. */
export const MAXIMO_INTENSIFICACIONES_POR_CICLO = 4;

/** RN-16: máximo de materias previas en la misma fecha de mesa de examen. */
export const MAXIMO_PREVIAS_MISMA_FECHA_MESA = 3;
