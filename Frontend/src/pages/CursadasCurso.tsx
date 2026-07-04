import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { Aula } from '../types/Aula';
import { cicloLectivoActual, nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import EstadoCarga from '../components/elements/EstadoCarga';

function CursadasCurso() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: aulasData, loading: loadingAulas, error: errorAulas } = useFetch<Aula[]>('/data/aulas.json');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useFetch<CicloLectivo[]>('/data/ciclosLectivos.json');

  const curso = (cursosData ?? []).find(c => String(c.id) === id);
  const materias = materiasData ?? [];
  const aulas = aulasData ?? [];
  const ciclos = ciclosData ?? [];

  // El ciclo activo de esta sesión (o, si todavía no se eligió ninguno, el
  // marcado `activo` en los datos como semilla). Ver CicloLectivoContext.
  const { cicloLectivoActivoId } = useCicloLectivo();
  const cicloActivoId = cicloLectivoActivoId ?? ciclos.find(c => c.activo)?.id;
  const cicloActivo = ciclos.find(c => c.id === cicloActivoId);
  const esCicloActual = cicloActivo !== undefined && cicloActivo.id === cicloLectivoActual(ciclos)?.id;
  const cursadas = (cursadasData ?? []).filter(c => String(c.cursoId) === id && c.cicloLectivoId === cicloActivo?.id);

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const nombreAula = (aulaId: number) => aulas.find(a => a.id === aulaId)?.nombre ?? '—';
  const nombreAnio = (cicloLectivoId: number) => {
    const ciclo = ciclos.find(c => c.id === cicloLectivoId);
    return ciclo ? nombreCicloLectivo(ciclo) : '—';
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingCursos || loadingCursadas || loadingMaterias || loadingAulas || loadingCiclos;
  const conError = errorCursos || errorCursadas || errorMaterias || errorAulas || errorCiclos;
  if (cargando || conError) return <EstadoCarga loading={cargando} error={conError} />;

  if (!curso) {
    return (
      <div className="flex flex-col gap-6">
        <button
          onClick={() => navigate(-1)}
          className="cursor-pointer self-start flex items-center gap-sm px-3 py-1.5 text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150"
        >
          <span className="material-symbols-outlined text-[1.25rem]">arrow_back</span>
          Volver
        </button>
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Curso no encontrado</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            No existe un curso con el id {id}.
          </p>
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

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

        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            Cursadas de {nombreCurso(curso)}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            {cicloActivo
              ? `Materias que se cursan en este curso durante el ciclo lectivo ${nombreCicloLectivo(cicloActivo)}${esCicloActual ? ' (actual)' : ''}.`
              : 'No hay un ciclo lectivo activo configurado.'}
          </p>
        </div>
      </div>

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {cursadas.length} {cursadas.length === 1 ? 'cursada en total' : 'cursadas en total'}
      </p>

      {/* Tabla */}
      {!cicloActivo ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Marcá un ciclo lectivo como activo para ver las cursadas de este curso.
        </div>
      ) : cursadas.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Este curso no tiene cursadas registradas en el ciclo lectivo activo.
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Materia</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Aula</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Ciclo Lectivo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Tipo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Cant. de clases</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {cursadas.map(cursada => (
                  <tr key={cursada.id} className="hover:bg-surface-container-high transition-colors duration-150">
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{nombreMateria(cursada.materiaId)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{nombreAula(cursada.aulaId)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{nombreAnio(cursada.cicloLectivoId)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                        {cursada.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{cursada.cantidadClases}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {cursadas.length} {cursadas.length === 1 ? 'cursada' : 'cursadas'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {cursadas.map(cursada => (
              <div
                key={cursada.id}
                className="bg-background rounded-xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <p className="font-body text-body-sm text-on-surface font-medium">{nombreMateria(cursada.materiaId)}</p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                    {cursada.tipo}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                  <span>Aula: {nombreAula(cursada.aulaId)}</span>
                  <span>Ciclo: {nombreAnio(cursada.cicloLectivoId)}</span>
                  <span>{cursada.cantidadClases} clases</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

    </div>
  );
}

export default CursadasCurso;
