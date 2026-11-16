import { useParams, useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import type { Estudiante } from '../types/Estudiante';
import type { Inscripcion } from '../types/Inscripcion';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import { nombreCurso, type Curso } from '../types/Curso';
import { cicloLectivoActual, nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import EstadoBadge from '../components/elements/EstadoBadge';
import SeccionInfo from '../components/elements/SeccionInfo';
import CampoDetalle from '../components/elements/CampoDetalle';
import AccionesInscripcion from '../components/elements/AccionesInscripcion';
import EstadoCarga from '../components/elements/EstadoCarga';
import { formatFecha } from '../constants/fechas';

// Detalle de un matriculado desde "Ver Matriculados" (Estructura Institucional): misma
// ficha que DetalleEstudianteMiCurso, salvo que en vez de asistencias se muestran las
// cursadas de ESTE curso a las que está inscripto, con la posibilidad de desinscribirlo.
function DetalleMatriculadoCurso() {
  const { cursoId, id } = useParams<{ cursoId: string; id: string }>();
  const navigate = useNavigate();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useApiFetch<Curso[]>('/cursos');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useApiFetch<Estudiante[]>('/estudiantes');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useApiFetch<Cursada[]>('/cursadas');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');
  const { data: inscripcionesData, setData: setInscripciones, loading: loadingInscripciones, error: errorInscripciones } = useApiFetch<Inscripcion[]>('/inscripciones');

  const curso = (cursosData ?? []).find(c => String(c.id) === cursoId);
  const estudiante = (estudiantesData ?? []).find(e => String(e.id) === id);
  const cursadasTodas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const ciclos = ciclosData ?? [];
  const inscripciones = inscripcionesData ?? [];

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const nombreCicloDeCursada = (cicloLectivoId: number) => {
    const ciclo = ciclos.find(c => c.id === cicloLectivoId);
    return ciclo ? nombreCicloLectivo(ciclo) : '—';
  };

  // Cursadas de ESTE curso a las que el estudiante está inscripto (puede haberlas de
  // más de un ciclo lectivo si nunca se desinscribió de las anteriores).
  const cursadasDelCurso = estudiante && curso
    ? inscripciones
        .filter(i => i.estudianteDni === estudiante.dni)
        .map(inscripcion => {
          const cursada = cursadasTodas.find(c => c.id === inscripcion.cursadaId);
          return cursada && cursada.cursoId === curso.id ? { inscripcion, cursada } : null;
        })
        .filter((x): x is { inscripcion: Inscripcion; cursada: Cursada } => x !== null)
    : [];

  // Baja, reincorporación y borrado de la inscripción: el back valida (no se borran notas ni se
  // da de baja una Aprobada/Desaprobada) y recalcula la matrícula (RN-14).
  const actualizarInscripcion = (actualizada: Inscripcion) =>
    setInscripciones(prev => (prev ?? []).map(i => i.id === actualizada.id ? { ...i, ...actualizada } : i));
  const quitarInscripcion = (idInscripcion: number) =>
    setInscripciones(prev => (prev ?? []).filter(i => i.id !== idInscripcion));
  const cicloActualId = cicloLectivoActual(ciclos)?.id;

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingCursos || loadingEstudiantes || loadingCursadas || loadingMaterias
    || loadingCiclos || loadingInscripciones;
  const conError = errorCursos || errorEstudiantes || errorCursadas || errorMaterias
    || errorCiclos || errorInscripciones;
  if (cargando || conError) return <EstadoCarga loading={cargando} error={conError} />;

  if (!curso || !estudiante) {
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
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Estudiante no encontrado</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            No existe un estudiante con el id {id} en este curso.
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
            {estudiante.apellido}, {estudiante.nombre}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Estudiante de {nombreCurso(curso)}
          </p>
        </div>
      </div>

      {/* Datos personales */}
      <SeccionInfo icono="person" titulo="Datos personales">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <CampoDetalle label="DNI"                 value={estudiante.dni} />
          <CampoDetalle label="CUIL"                value={estudiante.cuil} />
          <CampoDetalle label="Email"               value={estudiante.email} />
          <CampoDetalle label="Teléfono"            value={estudiante.telefono} />
          <CampoDetalle label="Fecha de Nacimiento" value={formatFecha(estudiante.fechaNacimiento)} />
          <CampoDetalle label="Nacionalidad"        value={estudiante.nacionalidad} />
          <CampoDetalle label="Edad"                value={`${estudiante.edad} años`} />
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">Estado</span>
            <EstadoBadge estado={estudiante.estado} />
          </div>
        </div>
      </SeccionInfo>

      {/* Cursadas del curso */}
      <SeccionInfo icono="school" titulo="Cursadas del Curso">
        {cursadasDelCurso.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            No tiene inscripciones a cursadas de este curso.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant">
            {cursadasDelCurso.map(({ inscripcion, cursada }) => (
              <div
                key={inscripcion.id}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-4 py-4 first:pt-0 last:pb-0 items-center"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Materia</span>
                  <span className="font-body text-body-sm text-on-surface font-medium">{nombreMateria(cursada.materiaId)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Ciclo Lectivo</span>
                  <span className="font-body text-body-sm text-on-surface-variant">{nombreCicloDeCursada(cursada.cicloLectivoId)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Tipo</span>
                  <span className="w-fit px-2.5 py-1 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                    {inscripcion.tipo}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Estado</span>
                  <EstadoBadge estado={inscripcion.estado} />
                </div>
                <div className="flex items-center justify-start lg:justify-end gap-xs">
                  <AccionesInscripcion
                    inscripcion={inscripcion}
                    descripcion={`${estudiante.apellido}, ${estudiante.nombre} (${nombreMateria(cursada.materiaId)})`}
                    motivoDeshabilitado={cursada.cicloLectivoId === cicloActualId ? undefined : 'No disponible: ciclo lectivo histórico'}
                    onCambioEstado={actualizarInscripcion}
                    onEliminada={quitarInscripcion}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </SeccionInfo>

    </div>
  );
}

export default DetalleMatriculadoCurso;
