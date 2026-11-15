import { Fragment, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useBusqueda } from '../hooks/useBusqueda';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import { nombreCurso } from '../types/Curso';
import type { Totalizadora } from '../types/Reportes';
import EstadoCarga from '../components/elements/EstadoCarga';
import CicloEnVista from '../components/elements/CicloEnVista';
import EstadoBadge from '../components/elements/EstadoBadge';
import Buscador from '../components/elements/Buscador';
import { abreviarPeriodo } from '../constants/periodoCargaForm';
import { normalizarBusqueda as norm } from '../constants/normalizarTexto';

const celda = (valor: number | string | null | undefined) => (valor === null || valor === undefined ? '—' : valor);

// Totalizadora: por cada matriculado del curso, sus cursadas (y las intensificaciones que cursa
// acá) con la nota de cada período de carga, la nota final, el estado y las inasistencias. Los
// datos salen de `GET /api/reportes/totalizadora/:cursoId`, que arma todo en el back.
function TotalizadoraCurso() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Ciclo activo de la sesión (se cambia en Estructura institucional › Ciclos lectivos).
  const { cicloLectivoActivoId } = useCicloLectivo();

  const { data: reporte, loading, error, recargar } = useApiFetch<Totalizadora>(
    id ? `/reportes/totalizadora/${id}${cicloLectivoActivoId !== null ? `?cicloLectivoId=${cicloLectivoActivoId}` : ''}` : null
  );

  // La totalizadora se arma en el back con los períodos de carga que existan al pedirla. Para
  // que un período, una nota o una asistencia cargados mientras esta pantalla quedó abierta se
  // vean, se vuelve a pedir al volver a la pestaña y con el botón "Actualizar".
  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') recargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [recargar]);

  const { busquedaMatriculados, setBusquedaMatriculados } = useBusqueda();

  if (loading && !reporte) return <EstadoCarga loading={loading} error={error} />;
  if (error || !reporte) return <EstadoCarga loading={false} error={error ?? 'No se pudo cargar la totalizadora.'} />;

  const { curso, cicloLectivo, periodos, estudiantes } = reporte;
  const estudiantesFiltrados = estudiantes.filter(e =>
    norm(`${e.apellido} ${e.nombre}`).includes(norm(busquedaMatriculados))
  );
  // Columnas fijas de la derecha: nota final, estado e inasistencias.
  const columnas = periodos.length + 3;

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div className="flex flex-col gap-3">
        <button
          onClick={() => navigate(-1)}
          className="cursor-pointer self-start flex items-center gap-xs px-3 py-1.5 text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150"
        >
          <span className="material-symbols-outlined text-[1.25rem]">arrow_back</span>
          Volver
        </button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-headline text-headline-md font-bold text-on-surface">
              Totalizadora — {nombreCurso(curso)}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              Notas por período de carga de cada cursada. Las columnas son todos los períodos de carga del ciclo: si se agrega uno, aparece acá.
            </p>
          </div>

          <div className="flex items-end gap-4 flex-wrap">
            <button
              onClick={recargar}
              disabled={loading}
              className="cursor-pointer flex items-center gap-xs px-3 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[1.25rem]">refresh</span>
              Actualizar
            </button>
            <CicloEnVista ciclo={cicloLectivo} />
          </div>
        </div>
      </div>

      {estudiantes.length > 0 && (
        <Buscador
          valor={busquedaMatriculados}
          onChange={setBusquedaMatriculados}
          placeholder="Buscar por nombre o apellido..."
        />
      )}

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {busquedaMatriculados
          ? `${estudiantesFiltrados.length} de ${estudiantes.length} ${estudiantes.length === 1 ? 'matriculado' : 'matriculados'} encontrado${estudiantesFiltrados.length !== 1 ? 's' : ''}`
          : `${estudiantes.length} ${estudiantes.length === 1 ? 'matriculado' : 'matriculados'} en total`}
      </p>

      {/* Listado */}
      {estudiantes.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Este curso no tiene estudiantes matriculados en el ciclo lectivo elegido.
        </div>
      ) : estudiantesFiltrados.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          No se encontraron matriculados que coincidan con la búsqueda.
        </div>
      ) : (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estudiante / Cursada</th>
                  {periodos.map(periodo => (
                    <th
                      key={periodo.id}
                      title={periodo.descripcion}
                      className="text-left px-2 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                    >
                      {abreviarPeriodo(periodo.descripcion)}
                    </th>
                  ))}
                  <th className="text-left px-2 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Nota final</th>
                  <th className="text-left px-2 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  <th className="text-left px-2 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Inasist.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {estudiantesFiltrados.map(estudiante => (
                  <Fragment key={estudiante.id}>
                    <tr className="bg-surface-container/60">
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface font-semibold whitespace-nowrap">
                        {estudiante.apellido}, {estudiante.nombre}
                        <span className="font-normal text-on-surface-variant"> · DNI {estudiante.dni}</span>
                      </td>
                      <td colSpan={columnas}></td>
                    </tr>
                    {estudiante.filas.length === 0 ? (
                      <tr>
                        <td colSpan={columnas + 1} className="px-4 py-3 pl-8 font-body text-body-sm text-on-surface-variant">
                          Sin inscripciones en este curso.
                        </td>
                      </tr>
                    ) : (
                      estudiante.filas.map(fila => (
                        <tr key={fila.inscripcionId} className="hover:bg-surface-container-high transition-colors duration-150">
                          <td className="px-4 py-3 pl-8 font-body text-body-sm text-on-surface whitespace-nowrap">
                            {fila.materia}
                            {fila.intensificacion && <span className="text-on-surface-variant"> · Intensificación</span>}
                          </td>
                          {periodos.map(periodo => (
                            <td key={periodo.id} className="px-2 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                              {celda(fila.notas[periodo.id]?.calificacion)}
                            </td>
                          ))}
                          <td className="px-2 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{celda(fila.notaFinal)}</td>
                          <td className="px-2 py-3 whitespace-nowrap"><EstadoBadge estado={fila.estado} /></td>
                          <td className="px-2 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{fila.inasistencias}</td>
                        </tr>
                      ))
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
            <p className="font-body text-body-sm text-on-surface-variant">
              {estudiantesFiltrados.length} {estudiantesFiltrados.length === 1 ? 'matriculado' : 'matriculados'}
              {busquedaMatriculados && ` encontrado${estudiantesFiltrados.length !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default TotalizadoraCurso;
