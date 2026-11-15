import { z } from 'zod';
import { SOLO_NUMEROS } from '../../constants/regexPatterns';
import { NOTAS_VALORATIVAS_OPCIONES } from '../../constants/cargaForm';
import type { TipoCalificacion } from '../PeriodoCarga';

// Ni la calificación ni las inasistencias son obligatorias: un campo vacío significa que
// esa carga queda en null para ese estudiante. Si se completan, se valida su formato.
// La calificación Numérica admite decimales (en la base es un float: 7,5); la de Intensificación
// es la calificación final y es un entero (1 a 10).
// Acepta coma o punto como separador decimal.
const NUMERO_DECIMAL = /^\d+([.,]\d+)?$/;
const aNumero = (valor: string) => Number(valor.replace(',', '.'));

export const crearCargaSchema = (tipo: TipoCalificacion, cantidadClases: number) =>
  z.object({
    calificacion:
      tipo === 'Numerica'
        ? z
            .string()
            .refine(val => val === '' || NUMERO_DECIMAL.test(val), 'Ingresá un número (podés usar decimales)')
            .refine(val => val === '' || (aNumero(val) >= 1 && aNumero(val) <= 10), 'La calificación debe ser entre 1 y 10')
        : tipo === 'Intensificacion'
        ? z
            .string()
            .refine(val => val === '' || SOLO_NUMEROS.test(val), 'Solo se permiten números enteros')
            .refine(val => val === '' || (Number(val) >= 1 && Number(val) <= 10), 'La calificación debe ser entre 1 y 10')
        : z
            .string()
            .refine(val => val === '' || (NOTAS_VALORATIVAS_OPCIONES as string[]).includes(val), 'Calificación inválida'),

    inasistencias: z
      .string()
      .refine(val => val === '' || SOLO_NUMEROS.test(val), 'Solo se permiten números')
      .refine(
        val => val === '' || cantidadClases <= 0 || Number(val) <= cantidadClases,
        `Las inasistencias no pueden superar la cantidad de clases dictadas (${cantidadClases})`
      ),
  });

export type CargaFormData = z.infer<ReturnType<typeof crearCargaSchema>>;
