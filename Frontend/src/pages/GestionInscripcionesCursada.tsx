import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useToast } from '../hooks/useToast';
import { useBusqueda } from '../hooks/useBusqueda';
import { useAuth } from '../hooks/useAuth';
import { PERMISOS } from '../constants/permisos';
import { apiFetch, ApiError } from '../services/api';
import { normalizarBusqueda as norm } from '../constants/normalizarTexto';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { Estudiante } from '../types/Estudiante';
import type { Matricula } from '../types/Matricula';
import { evaluarElegibilidadCursada, motivoSinNotaFinal, porcentajeAsistenciaInscripcion, promedioCargaHorariaCiclo, type Inscripcion, type TipoInscripcion } from '../types/Inscripcion';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { PeriodoCarga } from '../types/PeriodoCarga';
import type { CargaValorativa } from '../types/CargaValorativa';
import type { CargaNumerica } from '../types/CargaNumerica';
import type { CargaIntensificacion } from '../types/CargaIntensificacion';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Personal } from '../types/Personal';
import type { Aula } from '../types/Aula';
import { cicloLectivoActual, type CicloLectivo } from '../types/CicloLectivo';
import { Buscador } from '../components/elements/Buscador';
import EstadoBadge from '../components/elements/EstadoBadge';
import AccionesInscripcion from '../components/elements/AccionesInscripcion';
import SeleccionEstudianteInscripcionModal from '../components/modals/SeleccionEstudianteInscripcionModal';
import type { CursadaOpcion } from '../types/Cursada';
import DetalleInscripcionModal from '../components/modals/DetalleInscripcionModal';
import EstadoCarga from '../components/elements/EstadoCarga';
import { TOAST } from '../constants/toastMessages';
import { diasHasta, hoyISO } from '../constants/fechas';
import { SOLO_NUMEROS } from '../constants/regexPatterns';
import { abreviarPeriodo } from '../constants/periodoCargaForm';
import { asignacionQueCubreCursada, asignacionPreceptorDeCurso } from '../constants/cursadasCobertura';
import CicloEnVista from '../components/elements/CicloEnVista';

import TarjetaMobile from '../components/elements/TarjetaMobile';
function GestionInscripcionesCursada() {
  const { cursoId, cursadaId } = useParams<{ cursoId: string; cursadaId: string }>();
  const navigate = useNavigate();

  const { tienePermiso } = useAuth();
  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useApiFetch<Curso[]>('/cursos');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useApiFetch<Cursada[]>('/cursadas');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useApiFetch<Estudiante[]>('/estudiantes');
  const { data: matriculasData, setData: setMatriculas, loading: loadingMatriculas, error: errorMatriculas } = useApiFetch<Matricula[]>('/matriculas');
  const { data: inscripcionesData, setData: setInscripciones, loading: loadingInscripciones, error: errorInscripciones } = useApiFetch<Inscripcion[]>('/inscripciones');
  const { data: bloquesData, loading: loadingBloques, error: errorBloques } = useApiFetch<BloqueHorario[]>('/bloques-horarios');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');
  const { data: periodosData, loading: loadingPeriodos, error: errorPeriodos } = useApiFetch<PeriodoCarga[]>('/periodos-carga');
  const { data: cargasValorativasData, loading: loadingCV, error: errorCV } = useApiFetch<CargaValorativa[]>(tienePermiso(PERMISOS.CARGAS_VALORATIVAS.ver) ? '/cargas-valorativas' : null);
  const { data: cargasNumericasData, loading: loadingCN, error: errorCN } = useApiFetch<CargaNumerica[]>(tienePermiso(PERMISOS.CARGAS_NUMERICAS.ver) ? '/cargas-numericas' : null);
  const { data: cargasIntensificacionData, loading: loadingCI, error: errorCI } = useApiFetch<CargaIntensificacion[]>(tienePermiso(PERMISOS.CARGAS_INTENSIFICACION.ver) ? '/cargas-intensificacion' : null);
  const { data: aulasData, loading: loadingAulas, error: errorAulas } = useApiFetch<Aula[]>('/aulas');
  const { data: horariosData, loading: loadingHorarios, error: errorHorarios } = useApiFetch<AsignacionHoraria[]>('/asignaciones-horarias');
  const { data: personalData, loading: loadingPersonal, error: errorPersonal } = useApiFetch<Personal[]>('/personal');

  const cursos = cursosData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const estudiantes = estudiantesData ?? [];
  const inscripciones = inscripcionesData ?? [];
  const bloques = bloquesData ?? [];
  const ciclos = ciclosData ?? [];
  const periodos = periodosData ?? [];
  const cargasValorativas = cargasValorativasData ?? [];
  const cargasNumericas = cargasNumericasData ?? [];
  const cargasIntensificacion = cargasIntensificacionData ?? [];
  const aulas = aulasData ?? [];
  const horarios = horariosData ?? [];
  const personal = personalData ?? [];

  const curso = cursos.find(c => String(c.id) === cursoId);
  const cursada = cursadas.find(c => String(c.id) === cursadaId && String(c.cursoId) === cursoId);

  // Profesor a cargo: la asignación horaria de tipo Profesor, vigente, cuyos bloques cubren
  // esta cursada (mismo criterio que se usa para no permitir cursadas duplicadas al asignar).
  const asignacionProfesor = cursada ? asignacionQueCubreCursada(cursada.id, horarios) : undefined;
  const profesorACargo = asignacionProfesor ? personal.find(p => p.id === asignacionProfesor.personalId) : undefined;

  // Preceptor a cargo del curso de esta cursada (a diferencia del profesor, está a cargo de
  // uno o más cursos enteros, no de una cursada puntual).
  const asignacionPreceptor = curso ? asignacionPreceptorDeCurso(curso.id, horarios) : undefined;
  const preceptorACargo = asignacionPreceptor ? personal.find(p => p.id === asignacionPreceptor.personalId) : undefined;

  const esCicloActualEfectivo = cursada !== undefined && cursada.cicloLectivoId === cicloLectivoActual(ciclos)?.id;
  const cicloDeLaCursada = ciclos.find(c => c.id === cursada?.cicloLectivoId);

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const estudianteDe = (dni: number) => estudiantes.find(e => e.dni === dni);

  const inscripcionesDeCursada = cursada ? inscripciones.filter(i => i.cursadaId === cursada.id) : [];

  // Todos los períodos de carga del ciclo lectivo de esta cursada, del más reciente al más antiguo.
  const periodosDeCiclo = cursada
    ? [...periodos].filter(p => p.cicloLectivoId === cursada.cicloLectivoId).sort((a, b) => b.fechaIni.localeCompare(a.fechaIni))
    : [];

  // Columnas de notas del listado: solo períodos ya concluidos (los mismos que se ven en el
  // detalle), del más antiguo al más reciente para que las columnas se agreguen hacia la derecha.
  const periodosTabla = [...periodosDeCiclo]
    .filter(periodo => diasHasta(periodo.fechaFin) < 0)
    .sort((a, b) => a.fechaIni.localeCompare(b.fechaIni));

  const cargaDeEnPeriodo = (inscripcionId: number, periodo?: PeriodoCarga): CargaValorativa | CargaNumerica | undefined => {
    if (!periodo) return undefined;
    return periodo.tipo === 'Numerica'
      ? cargasNumericas.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodo.id)
      : cargasValorativas.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodo.id);
  };

  // El % de asistencia es el mismo en todas las pantallas: las inasistencias de cada carga son las
  // de su período, y las de la cursada son la suma de todos los períodos.
  const calcularPorcentajeAsistencia = (inscripcionId: number): number | null =>
    cursada
      ? porcentajeAsistenciaInscripcion(
          cursada.cantidadClases,
          cargasNumericas.filter(c => c.inscripcionId === inscripcionId),
          cargasValorativas.filter(c => c.inscripcionId === inscripcionId),
        )
      : null;

  const { busquedaInscripciones, setBusquedaInscripciones } = useBusqueda();
  const inscripcionesFiltradas = inscripcionesDeCursada.filter(i => {
    const estudiante = estudianteDe(i.estudianteDni);
    return estudiante !== undefined && norm(`${estudiante.apellido} ${estudiante.nombre}`).includes(norm(busquedaInscripciones));
  });

  // ── Elegibilidad para inscribirse a esta cursada ────────────────────────────
  // La matriculación ya no es un requisito previo: se deriva automáticamente
  // de las inscripciones del estudiante (ver handleInscribirSeleccionados). Toda la lógica de
  // elegibilidad (cupo de aula, topes de inscripciones/intensificación, horario, avisos de
  // carga horaria y turno) vive en evaluarElegibilidadCursada para no duplicarla con
  // DetalleEstudiante.tsx, que resuelve el mismo problema con la cursada como variable.
  const cursadasDelCicloDeLaCursada = cursada ? cursadas.filter(c => c.cicloLectivoId === cursada.cicloLectivoId) : [];
  const promedioCargaHoraria = promedioCargaHorariaCiclo(cursadasDelCicloDeLaCursada, bloques);
  const aulaDeCursada = cursada ? aulas.find(a => a.id === cursada.aulaId) : undefined;
  // El cupo cuenta solo las inscripciones vigentes (no oyentes, bajas ni aprobadas), igual que el back.
  const vigentesDeCursada = inscripciones.filter(i =>
    (i.cursadaId === cursada?.id || i.cursadaIntensificacionId === cursada?.id)
    && i.tipo !== 'Oyente' && i.estado !== 'Discontinuo' && i.estado !== 'Aprobada');
  const cupoAulaRestante = aulaDeCursada ? aulaDeCursada.capacidad - vigentesDeCursada.length : Infinity;

  const estudiantesConDisponibilidad = !cursada ? [] : estudiantes.map(est => {
    const elegibilidad = evaluarElegibilidadCursada({
      estudianteDni: est.dni,
      cursada,
      inscripciones,
      cursadas,
      bloques,
      aulas,
      cursos,
      cicloLectivoId: cursada.cicloLectivoId,
      promedioCargaHoraria,
    });
    return { estudiante: est, ...elegibilidad };
  });

  const [seleccionAbierta, setSeleccionAbierta] = useState(false);
  const { mostrarToast, mostrarError } = useToast();

  // ── Inscribir seleccionados ─────────────────────────────────────────────────

  // Cursadas donde se podría intensificar la materia de esta cursada (misma materia, mismo
  // ciclo lectivo, en cualquier curso): la cursada de destino es la misma para todo el lote.
  const cursadaIntensificacionOpciones: CursadaOpcion[] = cursada
    ? cursadas
        .filter(c => c.id !== cursada.id && c.materiaId === cursada.materiaId && c.cicloLectivoId === cursada.cicloLectivoId)
        .map(c => {
          const materiaDeC = materias.find(m => m.id === c.materiaId);
          const cursoDeC = cursos.find(cur => cur.id === c.cursoId);
          return { id: c.id, materiaNombre: materiaDeC?.nombre ?? '—', cursoNombre: cursoDeC ? nombreCurso(cursoDeC) : '—' };
        })
    : [];

  const handleInscribirSeleccionados = async (seleccion: { id: number; tipo: TipoInscripcion; cursadaIntensificacionId?: number }[]) => {
    if (!cursada || seleccion.length === 0 || !esCicloActualEfectivo) return;

    const hoy = hoyISO();
    const cicloActual = cicloLectivoActual(ciclos);
    let matriculasActuales = matriculasData ?? [];
    // Lo ya guardado se vuelca al estado SIEMPRE (también si una fila falla a mitad de camino).
    const nuevasInscripciones: Inscripcion[] = [];

    try {
      for (const { id, tipo, cursadaIntensificacionId } of seleccion) {
        const estudianteSel = estudiantes.find(e => e.id === id);
        if (!estudianteSel) continue;

        // El back exige que el estudiante esté matriculado en el ciclo para inscribirlo: si
        // todavía no lo está, se lo matricula en el curso de esta cursada (más abajo se ajusta
        // al curso más alto entre sus inscripciones).
        if (cicloActual && !matriculasActuales.some(m => m.estudianteDni === estudianteSel.dni && m.cicloLectivoId === cicloActual.id)) {
          const curso = cursos.find(c => c.id === cursada.cursoId);
          const matricula = await apiFetch<Matricula>('/matriculas', {
            method: 'POST',
            body: JSON.stringify({ estudianteDni: estudianteSel.dni, cursoId: cursada.cursoId, cicloLectivoId: cicloActual.id, fecha: hoy }),
          });
          if (curso) {
            matriculasActuales = [...matriculasActuales, { ...matricula, estudiante: estudianteSel, curso, cicloLectivo: cicloActual }];
          }
        }
        const creada = await apiFetch<Inscripcion>('/inscripciones', {
          method: 'POST',
          body: JSON.stringify({
            estudianteDni: estudianteSel.dni,
            cursadaId: cursada.id,
            tipo,
            ...(cursadaIntensificacionId !== undefined ? { cursadaIntensificacionId } : {}),
            fecha: hoy,
          }),
        });
        nuevasInscripciones.push({
          ...creada,
          estudiante: estudianteSel,
          cursada,
          cursadaIntensificacion: cursadaIntensificacionId !== undefined
            ? cursadas.find(c => c.id === cursadaIntensificacionId) ?? null
            : null,
        });
      }
      // La matrícula (curso más alto entre las inscripciones, RN-14) la recalcula el back al inscribir.
      setSeleccionAbierta(false);
      mostrarToast(TOAST.INSCRIPCION_CREADA);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo crear la inscripción.');
    } finally {
      setInscripciones(prev => [...(prev ?? []), ...nuevasInscripciones]);
      // La matrícula pudo cambiar de curso en el back: se vuelve a pedir en vez de recalcularla acá.
      apiFetch<Matricula[]>('/matriculas').then(setMatriculas).catch(() => setMatriculas(matriculasActuales));
    }
  };

  // Acciones de la inscripción (baja, reincorporar, eliminar): el back recalcula la matrícula.
  const actualizarInscripcion = (actualizada: Inscripcion) => {
    setInscripciones(prev => (prev ?? []).map(i => i.id === actualizada.id ? { ...i, ...actualizada } : i));
    apiFetch<Matricula[]>('/matriculas').then(setMatriculas).catch(() => {});
  };
  const quitarInscripcion = (id: number) => {
    setInscripciones(prev => (prev ?? []).filter(i => i.id !== id));
    apiFetch<Matricula[]>('/matriculas').then(setMatriculas).catch(() => {});
  };

  // ── Detalle de inscripto (notas por período, no solo la final) ──────────────

  const [detalleAbierto, setDetalleAbierto] = useState<number | null>(null);
  const [notaFinalInput, setNotaFinalInput] = useState('');
  const [errorNotaFinal, setErrorNotaFinal] = useState<string | undefined>(undefined);

  const inscripcionEnDetalle = inscripcionesDeCursada.find(i => i.id === detalleAbierto);
  const estudianteEnDetalle = inscripcionEnDetalle ? estudianteDe(inscripcionEnDetalle.estudianteDni) : undefined;

  const abrirDetalle = (inscripcion: Inscripcion) => {
    setDetalleAbierto(inscripcion.id);
    setNotaFinalInput(inscripcion.notaFinal != null ? String(inscripcion.notaFinal) : '');
    setErrorNotaFinal(undefined);
  };

  const cerrarDetalle = () => {
    setDetalleAbierto(null);
    setNotaFinalInput('');
    setErrorNotaFinal(undefined);
  };

  // Motivo por el que la nota final no se puede cargar todavía (el back lo vuelve a exigir). Al
  // corregir una nota ya cargada, las condiciones se evalúan como si la inscripción siguiera Regular.
  const motivoNotaFinal = (inscripcion: Inscripcion): string | undefined =>
    motivoSinNotaFinal({
      tipo: inscripcion.tipo,
      estado: inscripcion.notaFinal != null ? 'Regular' : inscripcion.estado,
      cantidadClases: cursada?.cantidadClases ?? 0,
      cargasNumericas: cargasNumericas.filter(c => c.inscripcionId === inscripcion.id),
      cargasValorativas: cargasValorativas.filter(c => c.inscripcionId === inscripcion.id),
      cargasIntensificacion: cargasIntensificacion.filter(c => c.inscripcionId === inscripcion.id),
    });

  const handleGuardarNotaFinal = async () => {
    if (!inscripcionEnDetalle || motivoNotaFinal(inscripcionEnDetalle)) return;

    if (notaFinalInput !== '') {
      if (!SOLO_NUMEROS.test(notaFinalInput) || Number(notaFinalInput) < 1 || Number(notaFinalInput) > 10) {
        setErrorNotaFinal('La nota debe ser entre 1 y 10');
        return;
      }
    }

    // Esta pantalla es la única que permite corregir una nota final ya cargada (ver
    // soloLecturaNotaFinal en Inscriptos de Cursada); si se corrige, el estado se recalcula
    // con el umbral vigente al momento de guardar (diciembre/enero/febrero: 4, resto: 7).
    // Borrar una nota ya cargada no se hace desde este campo: se avisa y no se manda el PUT.
    if (notaFinalInput === '' && inscripcionEnDetalle.notaFinal !== null) {
      mostrarError('No se puede borrar una nota final ya cargada.');
      return;
    }
    if (notaFinalInput === '') {
      cerrarDetalle();
      return;
    }

    // El estado (Aprobada/Desaprobado) lo calcula el back con el umbral del tipo: 7, o 4 si Intensifica.
    const notaFinal = Number(notaFinalInput);

    try {
      const actualizada = await apiFetch<Inscripcion>(`/inscripciones/${inscripcionEnDetalle.id}`, {
        method: 'PUT',
        body: JSON.stringify({ notaFinal }),
      });
      setInscripciones(prev => (prev ?? []).map(i => i.id === inscripcionEnDetalle.id
        ? { ...actualizada, estudiante: inscripcionEnDetalle.estudiante, cursada: inscripcionEnDetalle.cursada, cursadaIntensificacion: inscripcionEnDetalle.cursadaIntensificacion }
        : i
      ));
      mostrarToast(TOAST.NOTA_FINAL_GUARDADA);
      cerrarDetalle();
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar la nota final.');
    }
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingCursos || loadingCursadas || loadingMaterias || loadingEstudiantes
    || loadingMatriculas || loadingInscripciones || loadingBloques || loadingCiclos || loadingPeriodos || loadingCV || loadingCN || loadingAulas
    || loadingHorarios || loadingPersonal || loadingCI;
  const conError = errorCursos || errorCursadas || errorMaterias || errorEstudiantes
    || errorMatriculas || errorInscripciones || errorBloques || errorCiclos || errorPeriodos || errorCV || errorCN || errorAulas
    || errorHorarios || errorPersonal || errorCI;
  if (cargando || conError) return <EstadoCarga loading={cargando} error={conError} />;

  if (!curso || !cursada) {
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
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Cursada no encontrada</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            No existe la cursada solicitada para este curso.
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

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-headline text-headline-md font-bold text-on-surface">
              Inscripciones — {nombreMateria(cursada.materiaId)}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              Cursada de {nombreCurso(curso)}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              Profesor a cargo: {profesorACargo ? `${profesorACargo.apellido}, ${profesorACargo.nombre}` : 'Sin asignar'}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              Preceptor a cargo: {preceptorACargo ? `${preceptorACargo.apellido}, ${preceptorACargo.nombre}` : 'Sin asignar'}
            </p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-3 shrink-0">
            {cicloDeLaCursada && <CicloEnVista ciclo={cicloDeLaCursada} soloLectura={!esCicloActualEfectivo} />}
            {tienePermiso(PERMISOS.INSCRIPCIONES.crear) && (
              <button
                onClick={() => setSeleccionAbierta(true)}
                disabled={!esCicloActualEfectivo}
                title={esCicloActualEfectivo ? undefined : 'No se pueden agregar inscripciones: ciclo lectivo histórico'}
                className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
                Agregar Inscripción
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Buscador */}
      {inscripcionesDeCursada.length > 0 && (
        <Buscador value={busquedaInscripciones} onChange={setBusquedaInscripciones} placeholder="Buscar por nombre o apellido..." />
      )}

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {busquedaInscripciones
          ? `${inscripcionesFiltradas.length} de ${inscripcionesDeCursada.length} ${inscripcionesDeCursada.length === 1 ? 'inscripto' : 'inscriptos'} encontrado${inscripcionesFiltradas.length !== 1 ? 's' : ''}`
          : `${inscripcionesDeCursada.length} ${inscripcionesDeCursada.length === 1 ? 'inscripto' : 'inscriptos'} en total`}
      </p>

      {/* Listado */}
      {inscripcionesDeCursada.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Todavía no hay estudiantes inscriptos en esta cursada.
        </div>
      ) : inscripcionesFiltradas.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          No se encontraron inscriptos que coincidan con la búsqueda.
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
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">DNI</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Tipo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  {periodosTabla.length === 0 ? (
                    <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Notas</th>
                  ) : (
                    periodosTabla.map(periodo => (
                      <th key={periodo.id} className="text-left px-2 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                        {abreviarPeriodo(periodo.descripcion)}
                      </th>
                    ))
                  )}
                  <th className="w-16 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {inscripcionesFiltradas.map(inscripcion => {
                  const estudiante = estudianteDe(inscripcion.estudianteDni);
                  return (
                    <tr key={inscripcion.id} className="hover:bg-surface-container-high transition-colors duration-150">
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">
                        {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{estudiante ? estudiante.dni : '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                          {inscripcion.tipo}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <EstadoBadge estado={inscripcion.estado} />
                      </td>
                      {periodosTabla.length === 0 ? (
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">—</td>
                      ) : (
                        periodosTabla.map(periodo => (
                          <td key={periodo.id} className="px-2 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap text-left">
                            {cargaDeEnPeriodo(inscripcion.id, periodo)?.calificacion ?? '—'}
                          </td>
                        ))
                      )}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          onClick={() => abrirDetalle(inscripcion)}
                          title="Ver detalle"
                          aria-label="Ver detalle"
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                        </button>
                        <AccionesInscripcion
                          inscripcion={inscripcion}
                          descripcion={estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : 'el estudiante'}
                          motivoDeshabilitado={esCicloActualEfectivo ? undefined : 'No disponible: ciclo lectivo histórico'}
                          onCambioEstado={actualizarInscripcion}
                          onEliminada={quitarInscripcion}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
            <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {inscripcionesFiltradas.length} {inscripcionesFiltradas.length === 1 ? 'inscripto' : 'inscriptos'}
                {busquedaInscripciones && ` encontrado${inscripcionesFiltradas.length !== 1 ? 's' : ''}`}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {inscripcionesFiltradas.map(inscripcion => {
              const estudiante = estudianteDe(inscripcion.estudianteDni);
              return (
                <TarjetaMobile
                key={inscripcion.id}
                info={
                  <div>
                      <p className="font-body text-body-sm text-on-surface font-medium">
                        {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                      </p>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">DNI {estudiante ? estudiante.dni : '—'}</p>
                    </div>
                }
                acciones={
                  <>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                        {inscripcion.tipo}
                      </span>
                      <button
                        onClick={() => abrirDetalle(inscripcion)}
                        title="Ver detalle"
                        aria-label="Ver detalle"
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                      </button>
                      <AccionesInscripcion
                          inscripcion={inscripcion}
                          descripcion={estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : 'el estudiante'}
                          motivoDeshabilitado={esCicloActualEfectivo ? undefined : 'No disponible: ciclo lectivo histórico'}
                          onCambioEstado={actualizarInscripcion}
                          onEliminada={quitarInscripcion}
                        />
                  </>
                }
              >
                  <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                    <EstadoBadge estado={inscripcion.estado} />
                    {periodosTabla.length === 0 ? (
                      <span>Sin notas cargadas</span>
                    ) : (
                      <div className="flex items-center gap-3 flex-wrap">
                        {periodosTabla.map(periodo => (
                          <span key={periodo.id} className="flex flex-col items-start leading-tight">
                            <span className="text-[10px] uppercase tracking-wide text-on-surface-variant/70">
                              {abreviarPeriodo(periodo.descripcion)}
                            </span>
                            <span className="font-medium text-on-surface">
                              {cargaDeEnPeriodo(inscripcion.id, periodo)?.calificacion ?? '—'}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                
              </TarjetaMobile>
              );
            })}
          </div>
        </>
      )}

      {/* Modal de selección de estudiantes */}
      {seleccionAbierta && (
        <SeleccionEstudianteInscripcionModal
          estudiantes={estudiantesConDisponibilidad}
          cursadaIntensificacionOpciones={cursadaIntensificacionOpciones}
          cupoAulaRestante={cupoAulaRestante}
          onClose={() => setSeleccionAbierta(false)}
          onInscribirSeleccionados={handleInscribirSeleccionados}
        />
      )}

      {/* Modal de detalle del inscripto: notas de todos los períodos, no solo la final */}
      {inscripcionEnDetalle && estudianteEnDetalle && (
        <DetalleInscripcionModal
          estudiante={estudianteEnDetalle}
          notaFinal={notaFinalInput}
          errorNotaFinal={errorNotaFinal}
          porcentajeAsistencia={calcularPorcentajeAsistencia(inscripcionEnDetalle.id)}
          fecha={inscripcionEnDetalle.fecha}
          motivoBloqueoNotaFinal={motivoNotaFinal(inscripcionEnDetalle)}
          onClose={cerrarDetalle}
          onChangeNotaFinal={valor => { setNotaFinalInput(valor); setErrorNotaFinal(undefined); }}
          onGuardarNotaFinal={handleGuardarNotaFinal}
        />
      )}

    </div>
  );
}

export default GestionInscripcionesCursada;
