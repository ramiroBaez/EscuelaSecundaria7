import { nombreCurso } from '../../types/Curso';
import { nombreCicloLectivo } from '../../types/CicloLectivo';
import type { Boletin } from '../../types/Reportes';
import { abreviarPeriodo } from '../../constants/periodoCargaForm';
import { formatFecha, hoyISO } from '../../constants/fechas';

const celda = (valor: number | string | null | undefined) => (valor === null || valor === undefined ? '—' : valor);

/** El boletín de un estudiante: es el mismo markup en pantalla y en la hoja impresa. */
function BoletinDocumento({ boletin }: { boletin: Boletin }) {
  const { estudiante, cicloLectivo, curso, periodos, materias, asistencia } = boletin;

  return (
    <div className="flex flex-col gap-6 font-body text-body-sm text-on-surface">
      <div className="text-center">
        <p className="font-headline font-bold text-headline-md">Esc. de Educ. Secundaria N°7</p>
        <p className="font-headline font-bold">"Ernesto Che Guevara"</p>
        <p className="font-headline mt-2">Boletín — Ciclo lectivo {nombreCicloLectivo(cicloLectivo)}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
        <p>Estudiante: <strong>{estudiante.apellido}, {estudiante.nombre}</strong></p>
        <p>DNI: <strong>{estudiante.dni}</strong></p>
        <p>Curso: <strong>{curso ? nombreCurso(curso) : 'Sin matrícula en este ciclo'}</strong></p>
        <p>Libro {estudiante.libro} · Folio {estudiante.folio}</p>
      </div>

      {materias.length === 0 ? (
        <p className="text-on-surface-variant">El estudiante no tiene inscripciones en este ciclo lectivo.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant">
                <th className="text-left py-2 pr-3 font-label text-label-md">Materia</th>
                {periodos.map(periodo => (
                  <th key={periodo.id} title={periodo.descripcion} className="text-left py-2 px-2 font-label text-label-md whitespace-nowrap">
                    {abreviarPeriodo(periodo.descripcion)}
                  </th>
                ))}
                <th className="text-left py-2 px-2 font-label text-label-md whitespace-nowrap">Nota final</th>
                <th className="text-left py-2 px-2 font-label text-label-md">Estado</th>
                <th className="text-left py-2 px-2 font-label text-label-md">Inasist.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {materias.map(materia => (
                <tr key={materia.inscripcionId}>
                  <td className="py-2 pr-3">
                    {materia.materia}
                    {materia.intensificacion && <span className="text-on-surface-variant"> (intensificación)</span>}
                  </td>
                  {periodos.map(periodo => (
                    <td key={periodo.id} className="py-2 px-2">{celda(materia.notas[periodo.id]?.calificacion)}</td>
                  ))}
                  <td className="py-2 px-2">{celda(materia.notaFinal)}</td>
                  <td className="py-2 px-2">{materia.estado}</td>
                  <td className="py-2 px-2">{materia.inasistencias}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p>
        Asistencia institucional del ciclo: <strong>{asistencia.faltasCompletas}</strong> faltas completas,{' '}
        <strong>{asistencia.mediasFaltas}</strong> medias faltas ({asistencia.justificadas} justificadas).
      </p>

      <p className="text-right text-on-surface-variant">Emitido el {formatFecha(hoyISO())}</p>
    </div>
  );
}

export default BoletinDocumento;
