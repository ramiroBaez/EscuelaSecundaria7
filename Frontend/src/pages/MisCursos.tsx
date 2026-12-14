import { useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../constants/roles';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import { nombreCurso, type Curso } from '../types/Curso';
import { turnoLabel } from '../constants/cursoForm';
import EstadoCarga from '../components/elements/EstadoCarga';

import TarjetaMobile from '../components/elements/TarjetaMobile';
// Vista de solo lectura: no permite crear, editar ni eliminar cursos.
function MisCursos() {
  const navigate = useNavigate();
  const { tieneRol } = useAuth();
  const veTodos = tieneRol(ROLES.ADMINISTRADOR);
  const { cicloLectivoActivoId } = useCicloLectivo();
  // El backend resuelve cuáles son: los cursos que supervisa y los de las cursadas que dicta.
  const { data: cursosData, loading, error } = useApiFetch<Curso[]>(
    `/cursos/mios${cicloLectivoActivoId ? `?cicloLectivoId=${cicloLectivoActivoId}` : ''}`,
  );
  const cursos = cursosData ?? [];

  // ── Estados de carga ──────────────────────────────────────────────────────

  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div>
        <h1 className="font-headline text-headline-md font-bold text-on-surface">
          Mis Cursos
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant mt-1">
          {veTodos ? 'Listado de todos los cursos del sistema.' : 'Los cursos que tenés a cargo o en los que dictás clase.'}
        </p>
      </div>

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {cursos.length} {cursos.length === 1 ? 'curso' : 'cursos'} en total
      </p>

      {/* Listado */}
      {cursos.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          {veTodos ? 'No hay cursos registrados.' : 'No tenés cursos asignados.'}
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Curso</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Turno</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Orientación</th>
                  <th className="w-full"></th>
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {cursos.map(curso => (
                  <tr key={curso.id} className="hover:bg-surface-container-high transition-colors duration-150">
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{nombreCurso(curso)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                        {turnoLabel(curso.turno)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                      {curso.orientacion?.nombre ?? '—'}
                    </td>
                    <td></td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => navigate(`/seguimiento-evaluacion/mis-cursos/${curso.id}`)}
                        title="Ver matriculados"
                        aria-label="Ver matriculados"
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {cursos.length} {cursos.length === 1 ? 'curso' : 'cursos'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {cursos.map(curso => (
              <TarjetaMobile
                key={curso.id}
                info={
                  <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-body text-body-sm text-on-surface font-medium">{nombreCurso(curso)}</p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                    {turnoLabel(curso.turno)}
                  </span>
                  {curso.orientacion && (
                    <span className="font-body text-xs text-on-surface-variant">{curso.orientacion.nombre}</span>
                  )}
                </div>
                }
                acciones={
                  <>
                    <button
                  onClick={() => navigate(`/seguimiento-evaluacion/mis-cursos/${curso.id}`)}
                  title="Ver matriculados"
                  aria-label="Ver matriculados"
                  className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150 shrink-0"
                >
                  <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                </button>
                  </>
                }
              />
            ))}
          </div>
        </>
      )}

    </div>
  );
}

export default MisCursos;
