import { useState } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import { nombreCurso } from '../types/Curso';
import { nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import type { Metricas } from '../types/Reportes';
import EstadoCarga from '../components/elements/EstadoCarga';

/** Barra horizontal simple: sin librerías de gráficos, alcanza con un ancho en porcentaje. */
function Barra({ porcentaje, etiqueta }: { porcentaje: number; etiqueta: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={porcentaje}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={etiqueta}
      className="h-2.5 w-full rounded-full bg-surface-container-high overflow-hidden"
    >
      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, porcentaje))}%` }} />
    </div>
  );
}

function Indicador({ titulo, valor, detalle }: { titulo: string; valor: string | number; detalle?: string }) {
  return (
    <div className="bg-background rounded-xl border border-outline-variant shadow-sm p-5 flex flex-col gap-1">
      <span className="font-label text-label-md text-on-surface-variant">{titulo}</span>
      <span className="font-headline text-headline-md font-bold text-on-surface">{valor}</span>
      {detalle && <span className="font-body text-xs text-on-surface-variant">{detalle}</span>}
    </div>
  );
}

// Métricas del ciclo lectivo: matrícula por curso, % de aprobación por materia, libres e
// inasistencias promedio. Datos de `GET /api/reportes/metricas`.
function ReporteMetricas() {
  const [cicloId, setCicloId] = useState('');
  const { data: ciclosData } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');
  const { data: metricas, loading, error } = useApiFetch<Metricas>(
    `/reportes/metricas${cicloId ? `?cicloLectivoId=${cicloId}` : ''}`
  );

  const ciclos = [...(ciclosData ?? [])].sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));

  if ((loading && !metricas) || error || !metricas) return <EstadoCarga loading={loading} error={error} />;

  const maxMatriculados = Math.max(1, ...metricas.matriculaPorCurso.map(c => c.matriculados));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Métricas</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Indicadores del ciclo lectivo {nombreCicloLectivo(metricas.cicloLectivo)}.
          </p>
        </div>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface-variant">Ciclo lectivo</span>
          <select
            value={cicloId}
            onChange={e => setCicloId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-outline-variant bg-background text-on-surface font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container"
          >
            <option value="">Actual</option>
            {ciclos.map(ciclo => (
              <option key={ciclo.id} value={ciclo.id}>
                {nombreCicloLectivo(ciclo)}{ciclo.actual ? ' (actual)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Indicador titulo="Estudiantes matriculados" valor={metricas.totalMatriculados} />
        <Indicador titulo="Estudiantes en condición libre" valor={metricas.libres} detalle="Activos, a hoy" />
        <Indicador
          titulo="Inasistencias promedio"
          valor={metricas.inasistenciasPromedio}
          detalle={`Por inscripción (${metricas.inscripciones} inscripciones)`}
        />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-lg font-bold text-on-surface">Matrícula por curso</h2>
        {metricas.matriculaPorCurso.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">No hay matrículas en este ciclo lectivo.</p>
        ) : (
          <ul className="bg-background rounded-xl border border-outline-variant shadow-sm p-5 flex flex-col gap-4">
            {metricas.matriculaPorCurso.map(curso => (
              <li key={curso.cursoId} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3 font-body text-body-sm text-on-surface">
                <span>{nombreCurso({ nivel: curso.nivel as 1, nombre: curso.nombre })}</span>
                <Barra porcentaje={(curso.matriculados / maxMatriculados) * 100} etiqueta={`Matriculados en ${curso.nombre}`} />
                <span className="text-right font-medium">{curso.matriculados}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-lg font-bold text-on-surface">Aprobación por materia</h2>
        {metricas.aprobacionPorMateria.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">No hay inscripciones en este ciclo lectivo.</p>
        ) : (
          <ul className="bg-background rounded-xl border border-outline-variant shadow-sm p-5 flex flex-col gap-4">
            {metricas.aprobacionPorMateria.map(materia => (
              <li key={materia.materiaId} className="grid grid-cols-1 sm:grid-cols-[12rem_1fr_9rem] items-center gap-3 font-body text-body-sm text-on-surface">
                <span>{materia.materia}</span>
                <Barra porcentaje={materia.porcentaje} etiqueta={`Aprobación de ${materia.materia}`} />
                <span className="sm:text-right">
                  <strong>{materia.porcentaje}%</strong>{' '}
                  <span className="text-on-surface-variant">({materia.aprobados}/{materia.inscriptos})</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default ReporteMetricas;
