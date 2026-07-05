import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import type { Estudiante } from '../types/Estudiante';
import type { AsistenciaInstitucional } from '../types/AsistenciaInstitucional';
import { nombreCurso, type Curso } from '../types/Curso';
import EstadoBadge from '../components/elements/EstadoBadge';
import SeccionInfo from '../components/elements/SeccionInfo';
import CampoDetalle from '../components/elements/CampoDetalle';
import EstadoCarga from '../components/elements/EstadoCarga';
import { formatFecha } from '../constants/fechas';

// Detalle de un estudiante desde "Mis Cursos" (Seguimiento y Evaluación): una ficha
// acotada para docentes, sin datos de legajo, domicilio ni certificados/constancias
// (eso es propio de la gestión de Trayectorias Educativas). En su lugar, permite
// consultar la asistencia institucional registrada en una fecha puntual.
function DetalleEstudianteMiCurso() {
  const { cursoId, legajo } = useParams<{ cursoId: string; legajo: string }>();
  const navigate = useNavigate();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useFetch<Estudiante[]>('/data/estudiantes.json');
  const { data: asistenciasData, loading: loadingAsistencias, error: errorAsistencias } = useFetch<AsistenciaInstitucional[]>('/data/asistenciasInstitucionales.json');

  const curso = (cursosData ?? []).find(c => String(c.id) === cursoId);
  const estudiante = (estudiantesData ?? []).find(e => String(e.legajo) === legajo);
  const asistencias = asistenciasData ?? [];

  const [fechaBuscada, setFechaBuscada] = useState('');

  // A lo sumo una asistencia institucional por estudiante y por día.
  const asistenciaDelDia = estudiante && fechaBuscada
    ? asistencias.find(a => a.legajoEstudiante === estudiante.legajo && a.fecha === fechaBuscada)
    : undefined;

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingCursos || loadingEstudiantes || loadingAsistencias;
  const conError = errorCursos || errorEstudiantes || errorAsistencias;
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
            No existe un estudiante con el legajo {legajo} en este curso.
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

      {/* Asistencias */}
      <SeccionInfo icono="fact_check" titulo="Asistencias">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 w-full max-w-55">
            <label htmlFor="fechaAsistencia" className="font-label text-label-md text-on-surface-variant">
              Buscar por fecha
            </label>
            <input
              id="fechaAsistencia"
              type="date"
              value={fechaBuscada}
              onChange={e => setFechaBuscada(e.target.value)}
              style={{
                color: fechaBuscada ? 'var(--on-surface)' : 'color-mix(in srgb, var(--on-surface) 38%, transparent)',
                backgroundColor: 'var(--background)',
              }}
              className="w-full px-3 py-2 rounded-lg border border-outline-variant font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150"
            />
          </div>

          {fechaBuscada && (
            asistenciaDelDia ? (
              <div className="flex items-center justify-between gap-3 flex-wrap px-4 py-3 rounded-xl border border-outline-variant bg-surface-container">
                <span className="font-body text-body-sm text-on-surface font-medium">{formatFecha(asistenciaDelDia.fecha)}</span>
                <EstadoBadge estado={asistenciaDelDia.tipo} />
              </div>
            ) : (
              <p className="font-body text-body-sm text-on-surface-variant">
                No hay un registro de asistencia institucional para el {formatFecha(fechaBuscada)}.
              </p>
            )
          )}
        </div>
      </SeccionInfo>

    </div>
  );
}

export default DetalleEstudianteMiCurso;
