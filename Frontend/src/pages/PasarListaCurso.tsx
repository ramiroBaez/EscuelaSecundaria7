import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../hooks/useToast';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Matricula } from '../types/Matricula';
import type { EstudianteListado } from '../types/EstudianteListado';
import type { AsistenciaInstitucional } from '../types/AsistenciaInstitucional';
import type { Inscripcion } from '../types/Inscripcion';
import type { Cursada } from '../types/Cursada';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { Aula } from '../types/Aula';
import EstadoCarga from '../components/elements/EstadoCarga';
import { formatFecha, hoyISO } from '../constants/fechas';
import { DIAS_SEMANA_OPCIONES } from '../constants/bloqueHorarioForm';
import { TOAST } from '../constants/toastMessages';

// Día de la semana según la fecha del dispositivo (getDay: 0 domingo ... 6 sábado); la
// escuela no tiene clases los domingos, por eso ese caso no tiene bloque horario asociado.
const diaSemanaActual = () => DIAS_SEMANA_OPCIONES[new Date().getDay() - 1];

const horaActual = (): string => {
  const ahora = new Date();
  return `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
};

function PasarListaCurso() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { mostrarToast } = useToast();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: matriculasData, loading: loadingMatriculas, error: errorMatriculas } = useFetch<Matricula[]>('/data/matriculas.json');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useFetch<EstudianteListado[]>('/data/estudiantes_listado.json');
  const { data: asistenciasData, setData: setAsistencias, loading: loadingAsistencias, error: errorAsistencias } = useFetch<AsistenciaInstitucional[]>('/data/asistenciasInstitucionales.json');
  const { data: inscripcionesData, loading: loadingInscripciones, error: errorInscripciones } = useFetch<Inscripcion[]>('/data/inscripciones.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: bloquesData, loading: loadingBloques, error: errorBloques } = useFetch<BloqueHorario[]>('/data/bloquesHorarios.json');
  const { data: aulasData, loading: loadingAulas, error: errorAulas } = useFetch<Aula[]>('/data/aulas.json');

  const curso = (cursosData ?? []).find(c => String(c.id) === id);
  const estudiantes = estudiantesData ?? [];
  const inscripciones = inscripcionesData ?? [];
  const cursadas = cursadasData ?? [];
  const bloques = bloquesData ?? [];
  const aulas = aulasData ?? [];
  const hoy = hoyISO();

  const matriculados = (matriculasData ?? [])
    .filter(m => curso !== undefined && m.cursoId === curso.id)
    .map(m => estudiantes.find(e => e.legajo === m.legajoEstudiante))
    .filter((e): e is EstudianteListado => e !== undefined)
    .sort((a, b) => a.apellido.localeCompare(b.apellido));

  // Aula donde debería estar el estudiante en este momento, según el bloque horario (día +
  // franja) vigente de alguna de sus cursadas regulares. Si no tiene clase ahora, undefined.
  const aulaActualDe = (legajo: number): string | undefined => {
    const dia = diaSemanaActual();
    if (!dia) return undefined;
    const hora = horaActual();
    const inscripcionesDelEstudiante = inscripciones.filter(i => i.legajoEstudiante === legajo && i.estado === 'Regular');
    for (const insc of inscripcionesDelEstudiante) {
      const bloqueActual = bloques.find(b => b.cursadaId === insc.cursadaId && b.dia === dia && b.horaIni <= hora && hora < b.horaFin);
      if (!bloqueActual) continue;
      const cursada = cursadas.find(c => c.id === insc.cursadaId);
      const aula = cursada ? aulas.find(a => a.id === cursada.aulaId) : undefined;
      if (aula) return aula.nombre;
    }
    return undefined;
  };

  // Presente por defecto para todos; si ya se pasó lista hoy para este estudiante,
  // se respeta lo cargado (permite retomar la lista sin perder lo ya marcado).
  const [presentes, setPresentes] = useState<Record<number, boolean>>({});
  const [sincronizado, setSincronizado] = useState(false);

  if (!sincronizado && cursosData && matriculasData && estudiantesData && asistenciasData) {
    setSincronizado(true);
    const mapa: Record<number, boolean> = {};
    matriculados.forEach(est => {
      const registroHoy = asistenciasData.find(a => a.legajoEstudiante === est.legajo && a.fecha === hoy);
      mapa[est.legajo] = !registroHoy || registroHoy.tipo !== 'Falta Completa';
    });
    setPresentes(mapa);
  }

  const toggleAsistencia = (legajo: number) => {
    setPresentes(prev => ({ ...prev, [legajo]: !prev[legajo] }));
  };

  const cantidadAusentes = matriculados.filter(est => presentes[est.legajo] === false).length;

  // Ya se pasó lista hoy si al menos uno de los matriculados tiene un registro de hoy:
  // no se puede volver a cargar, solo consultar lo ya marcado.
  const yaPasoListaHoy = matriculados.length > 0 && matriculados.some(est =>
    (asistenciasData ?? []).some(a => a.legajoEstudiante === est.legajo && a.fecha === hoy)
  );

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = () => {
    if (yaPasoListaHoy) return;
    const legajosDeEsteCurso = matriculados.map(est => est.legajo);
    setAsistencias(prev => {
      const actuales = prev ?? [];
      // Se reemplaza el registro de hoy de cada matriculado (permite retomar/corregir la lista del día).
      const restantes = actuales.filter(a => !(a.fecha === hoy && legajosDeEsteCurso.includes(a.legajoEstudiante)));
      let proximoId = actuales.length > 0 ? Math.max(...actuales.map(a => a.id)) + 1 : 1;
      const nuevos: AsistenciaInstitucional[] = matriculados.map(est => ({
        id: proximoId++,
        legajoEstudiante: est.legajo,
        fecha: hoy,
        tipo: presentes[est.legajo] ? 'Asistencia Completa' : 'Falta Completa',
      }));
      return [...restantes, ...nuevos];
    });
    mostrarToast(TOAST.ASISTENCIA_GUARDADA);
    navigate(-1);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingCursos || loadingMatriculas || loadingEstudiantes || loadingAsistencias
    || loadingInscripciones || loadingCursadas || loadingBloques || loadingAulas;
  const conError = errorCursos || errorMatriculas || errorEstudiantes || errorAsistencias
    || errorInscripciones || errorCursadas || errorBloques || errorAulas;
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
            Pasar Lista — {nombreCurso(curso)}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            {formatFecha(hoy)} · Todos los estudiantes empiezan marcados como presentes; destildá para registrar una inasistencia.
          </p>
        </div>
      </div>

      {/* Aviso de lista ya pasada */}
      {yaPasoListaHoy && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container font-body text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[1.25rem] shrink-0">lock</span>
          Ya se pasó lista hoy en este curso. Podés consultar lo cargado, pero no se puede volver a registrar.
        </div>
      )}

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {matriculados.length} {matriculados.length === 1 ? 'estudiante' : 'estudiantes'}
        {cantidadAusentes > 0 && ` · ${cantidadAusentes} ${cantidadAusentes === 1 ? 'ausente' : 'ausentes'}`}
      </p>

      {/* Listado */}
      {matriculados.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Este curso todavía no tiene estudiantes matriculados.
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estudiante</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Legajo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Aula actual</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Presente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {matriculados.map(est => {
                  const presente = presentes[est.legajo] ?? true;
                  const aula = aulaActualDe(est.legajo);
                  return (
                    <tr key={est.legajo} className="hover:bg-surface-container-high transition-colors duration-150">
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{est.apellido}, {est.nombre}</td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{est.legajo}</td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{aula ?? '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`font-label text-xs font-medium ${presente ? 'text-on-surface-variant' : 'text-error'}`}>
                          {presente ? 'Presente' : 'Ausente'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={presente}
                          disabled={yaPasoListaHoy}
                          onChange={() => toggleAsistencia(est.legajo)}
                          className="w-4 h-4 accent-primary cursor-pointer rounded border-outline-variant disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {matriculados.map(est => {
              const presente = presentes[est.legajo] ?? true;
              const aula = aulaActualDe(est.legajo);
              return (
                <label
                  key={est.legajo}
                  className={`bg-background rounded-xl border border-outline-variant shadow-sm p-4 flex items-center justify-between gap-3 ${yaPasoListaHoy ? '' : 'cursor-pointer'}`}
                >
                  <div>
                    <p className="font-body text-body-sm text-on-surface font-medium">{est.apellido}, {est.nombre}</p>
                    <p className="font-body text-xs text-on-surface-variant mt-0.5">Legajo {est.legajo} · Aula: {aula ?? '—'}</p>
                    <span className={`font-label text-xs font-medium ${presente ? 'text-on-surface-variant' : 'text-error'}`}>
                      {presente ? 'Presente' : 'Ausente'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={presente}
                    disabled={yaPasoListaHoy}
                    onChange={() => toggleAsistencia(est.legajo)}
                    className="w-4 h-4 accent-primary cursor-pointer rounded border-outline-variant shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </label>
              );
            })}
          </div>

          {/* Guardar */}
          {!yaPasoListaHoy && (
            <button
              onClick={handleGuardar}
              className="cursor-pointer self-end px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
            >
              Guardar Asistencia
            </button>
          )}
        </>
      )}

    </div>
  );
}

export default PasarListaCurso;
