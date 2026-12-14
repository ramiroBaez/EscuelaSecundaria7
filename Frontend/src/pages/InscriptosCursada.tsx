import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useAuth } from '../hooks/useAuth';
import { PERMISOS } from '../constants/permisos';
import { useToast } from '../hooks/useToast';
import { apiFetch, ApiError } from '../services/api';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { Estudiante } from '../types/Estudiante';
import { motivoSinNotaFinal, porcentajeAsistenciaInscripcion, type Inscripcion } from '../types/Inscripcion';
import type { PeriodoCarga } from '../types/PeriodoCarga';
import type { CargaValorativa, NotaValorativa } from '../types/CargaValorativa';
import type { CargaNumerica } from '../types/CargaNumerica';
import type { CargaIntensificacion } from '../types/CargaIntensificacion';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Personal } from '../types/Personal';
import type { ErroresCarga } from '../types/formTypes/cargaFormTypes';
import { crearCargaSchema } from '../types/schemas/cargaSchema';
import { NOTAS_VALORATIVAS_OPCIONES } from '../constants/cargaForm';
import { estaVigente, diasHasta } from '../constants/fechas';
import { SOLO_NUMEROS } from '../constants/regexPatterns';
import { asignacionQueCubreCursada, asignacionPreceptorDeCurso } from '../constants/cursadasCobertura';
import EstadoBadge from '../components/elements/EstadoBadge';
import { BotonExportar } from '../components/elements/BotonExportar';
import EstadoCarga from '../components/elements/EstadoCarga';
import PorcentajeAsistencia from '../components/elements/PorcentajeAsistencia';
import DetalleInscripcionModal, { type PeriodoCargaResumen } from '../components/modals/DetalleInscripcionModal';
import { TOAST } from '../constants/toastMessages';

import TarjetaMobile from '../components/elements/TarjetaMobile';
// Vista de solo lectura respecto de las inscripciones: no permite agregarlas, editarlas
// ni eliminarlas. Lo único editable acá es la carga de calificaciones/inasistencias del
// período de carga vigente (si lo hay, en línea, con un guardado global) y la cantidad
// de clases dictadas de la cursada.
function InscriptosCursada() {
  const { cursadaId } = useParams<{ cursadaId: string }>();
  const navigate = useNavigate();

  const { tienePermiso } = useAuth();
  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useApiFetch<Curso[]>('/cursos');
  const { data: cursadasData, setData: setCursadas, loading: loadingCursadas, error: errorCursadas } = useApiFetch<Cursada[]>('/cursadas');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useApiFetch<Estudiante[]>('/estudiantes');
  const { data: inscripcionesData, setData: setInscripciones, loading: loadingInscripciones, error: errorInscripciones } = useApiFetch<Inscripcion[]>('/inscripciones');
  const { data: periodosData, loading: loadingPeriodos, error: errorPeriodos } = useApiFetch<PeriodoCarga[]>('/periodos-carga');
  const { data: cargasValorativasData, setData: setCargasValorativas, loading: loadingCV, error: errorCV } = useApiFetch<CargaValorativa[]>(tienePermiso(PERMISOS.CARGAS_VALORATIVAS.ver) ? '/cargas-valorativas' : null);
  const { data: cargasNumericasData, setData: setCargasNumericas, loading: loadingCN, error: errorCN } = useApiFetch<CargaNumerica[]>(tienePermiso(PERMISOS.CARGAS_NUMERICAS.ver) ? '/cargas-numericas' : null);
  const { data: cargasIntensificacionData, setData: setCargasIntensificacion, loading: loadingCI, error: errorCI } = useApiFetch<CargaIntensificacion[]>(tienePermiso(PERMISOS.CARGAS_INTENSIFICACION.ver) ? '/cargas-intensificacion' : null);
  const { data: horariosData, loading: loadingHorarios, error: errorHorarios } = useApiFetch<AsignacionHoraria[]>('/asignaciones-horarias');
  const { data: personalData, loading: loadingPersonal, error: errorPersonal } = useApiFetch<Personal[]>('/personal');

  const cursos = cursosData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const estudiantes = estudiantesData ?? [];
  const inscripciones = inscripcionesData ?? [];
  const periodos = periodosData ?? [];
  const cargasValorativas = cargasValorativasData ?? [];
  const cargasNumericas = cargasNumericasData ?? [];
  const cargasIntensificacion = cargasIntensificacionData ?? [];
  const horarios = horariosData ?? [];
  const personal = personalData ?? [];

  const cursada = cursadas.find(c => String(c.id) === cursadaId);
  const curso = cursada ? cursos.find(c => c.id === cursada.cursoId) : undefined;

  // Profesor a cargo: la asignación horaria de tipo Profesor, vigente, cuyos bloques cubren
  // esta cursada (mismo criterio que se usa para no permitir cursadas duplicadas al asignar).
  const asignacionProfesor = cursada ? asignacionQueCubreCursada(cursada.id, horarios) : undefined;
  const profesorACargo = asignacionProfesor ? personal.find(p => p.id === asignacionProfesor.personalId) : undefined;

  // Preceptor a cargo del curso de esta cursada (a diferencia del profesor, está a cargo de
  // uno o más cursos enteros, no de una cursada puntual).
  const asignacionPreceptor = curso ? asignacionPreceptorDeCurso(curso.id, horarios) : undefined;
  const preceptorACargo = asignacionPreceptor ? personal.find(p => p.id === asignacionPreceptor.personalId) : undefined;

  // El período de carga vigente es el que, para el ciclo lectivo de esta cursada,
  // tiene hoy dentro de su rango de fechas.
  // Puede haber más de uno a la vez (p. ej. una Intensificación abierta durante un bimestre): se
  // prioriza el de calificación Numérica/Valorativa, que alcanza a todos los inscriptos, y solo
  // si no hay ninguno se usa el de Intensificación.
  const periodosVigentes = cursada
    ? periodos.filter(p => p.cicloLectivoId === cursada.cicloLectivoId && estaVigente(p.fechaIni, p.fechaFin))
    : [];
  const periodoActivo = periodosVigentes.find(p => p.tipo !== 'Intensificacion') ?? periodosVigentes[0];

  // La carga de intensificación solo habilita cargar nota a los inscriptos para intensificar
  // (a diferencia de la numérica/valorativa, que habilita a cualquier inscripto de la cursada).
  const esIntensificacion = periodoActivo?.tipo === 'Intensificacion';

  // Con un período de Intensificación vigente, solo los inscriptos tipo "Intensifica" pueden
  // cargar nota; con Numérica/Valorativa, cualquier inscripto de la cursada puede hacerlo.
  // Los oyentes no tienen calificaciones, y solo se cargan inscripciones Regulares o Libres.
  const puedeCargarEnPeriodoActivo = (inscripcion: Inscripcion): boolean =>
    inscripcion.tipo !== 'Oyente'
    && (inscripcion.estado === 'Regular' || inscripcion.estado === 'Libre')
    && (!esIntensificacion || inscripcion.tipo === 'Intensifica');

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const estudianteDe = (dni: number) => estudiantes.find(e => e.dni === dni);

  const inscripcionesDeCursada = cursada ? inscripciones.filter(i => i.cursadaId === cursada.id) : [];

  // Todos los períodos de carga del ciclo lectivo de esta cursada, del más reciente al más antiguo.
  const periodosDeCiclo = cursada
    ? [...periodos].filter(p => p.cicloLectivoId === cursada.cicloLectivoId).sort((a, b) => b.fechaIni.localeCompare(a.fechaIni))
    : [];

  // Columnas de notas del listado (igual que en Gestión de Inscripciones de Cursada): solo
  // períodos ya concluidos, del más antiguo al más reciente para que las columnas se agreguen
  // hacia la derecha. El período vigente no entra acá: se sigue cargando en línea, aparte.
  const periodosTabla = [...periodosDeCiclo]
    .filter(periodo => diasHasta(periodo.fechaFin) < 0)
    .sort((a, b) => a.fechaIni.localeCompare(b.fechaIni));

  const cargaDeEnPeriodo = (inscripcionId: number, periodo?: PeriodoCarga): CargaValorativa | CargaNumerica | CargaIntensificacion | undefined => {
    if (!periodo) return undefined;
    if (periodo.tipo === 'Numerica') return cargasNumericas.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodo.id);
    if (periodo.tipo === 'Intensificacion') return cargasIntensificacion.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodo.id);
    return cargasValorativas.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodo.id);
  };

  // La calificación vive en `calificacion` (Numérica/Valorativa) o en `calificacionFinal`
  // (Intensificación): este helper la expone de forma uniforme para mostrarla en columnas.
  const calificacionDe = (carga?: CargaValorativa | CargaNumerica | CargaIntensificacion): NotaValorativa | number | null => {
    if (!carga) return null;
    return 'calificacionFinal' in carga ? carga.calificacionFinal : carga.calificacion;
  };

  // Las inasistencias solo se registran en las cargas Numérica y Valorativa: la de
  // Intensificación tiene únicamente la calificación final.
  const inasistenciasDe = (carga?: CargaValorativa | CargaNumerica | CargaIntensificacion): number | null =>
    carga && 'inasistencias' in carga ? carga.inasistencias : null;

  const cargaDe = (inscripcionId: number): CargaValorativa | CargaNumerica | CargaIntensificacion | undefined =>
    cargaDeEnPeriodo(inscripcionId, periodoActivo);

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

  // ── Cantidad de clases dictadas ─────────────────────────────────────────────

  // Se guarda recién al perder el foco (no en cada tecla) para no spamear al backend; mientras
  // tanto se muestra el valor que se está tipeando en este buffer local.
  const [cantidadClasesInput, setCantidadClasesInput] = useState<string | null>(null);

  const handleCambiarCantidadClases = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCantidadClasesInput(e.target.value.replace(/\D/g, ''));
  };

  // La cantidad de clases de una cursada de un ciclo histórico no se toca (lo rechaza el back).
  const cicloHistorico = cursada ? !cursada.cicloLectivo.actual : false;

  const handleGuardarCantidadClases = async () => {
    if (!cursada || cantidadClasesInput === null || cicloHistorico) return;
    const cantidad = cantidadClasesInput === '' ? 0 : Number(cantidadClasesInput);
    setCantidadClasesInput(null);
    if (cantidad === cursada.cantidadClases) return;
    try {
      const actualizada = await apiFetch<Cursada>(`/cursadas/${cursada.id}/cantidad-clases`, {
        method: 'PATCH',
        body: JSON.stringify({ cantidadClases: cantidad }),
      });
      setCursadas(prev => (prev ?? []).map(c => c.id === cursada.id
        ? { ...actualizada, curso: cursada.curso, materia: cursada.materia, aula: cursada.aula, cicloLectivo: cursada.cicloLectivo }
        : c
      ));
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo actualizar la cantidad de clases.');
    }
  };

  // ── Carga en línea de calificación e inasistencias ──────────────────────────
  // Ni la calificación ni las inasistencias son obligatorias: se puede guardar con
  // alguno de los dos (o ambos) en null. El guardado es global: un único botón
  // persiste los cambios pendientes de todos los estudiantes a la vez.

  const { mostrarToast, mostrarError } = useToast();
  const [inputsCarga, setInputsCarga] = useState<Record<number, { calificacion: string; inasistencias: string }>>({});
  const [erroresCarga, setErroresCarga] = useState<Record<number, ErroresCarga>>({});

  const valoresDe = (inscripcionId: number) => {
    const carga = cargaDe(inscripcionId);
    const calificacion = calificacionDe(carga);
    const inasistencias = inasistenciasDe(carga);
    return inputsCarga[inscripcionId] ?? {
      calificacion: calificacion != null ? String(calificacion) : '',
      inasistencias: inasistencias != null ? String(inasistencias) : '',
    };
  };

  const handleChangeCarga = (inscripcionId: number, campo: 'calificacion' | 'inasistencias', valor: string) => {
    setInputsCarga(prev => ({ ...prev, [inscripcionId]: { ...valoresDe(inscripcionId), [campo]: valor } }));
    setErroresCarga(prev => ({ ...prev, [inscripcionId]: { ...prev[inscripcionId], [campo]: undefined } }));
  };

  // Dropdown de calificación conceptual (TEA/TEP/TED), con el mismo estilo que el
  // resto de los selectores del sistema (botón + lista, en vez de un <select> nativo).
  // La lista de opciones se renderiza en un portal a document.body, posicionada en
  // "fixed" según la posición real del botón: al estar dentro de una tabla con
  // overflow-hidden (necesario para las esquinas redondeadas), si la lista fuera un
  // hijo normal quedaría recortada por ese contenedor.
  const [calificacionAbierta, setCalificacionAbierta] = useState<{ clave: string; left: number; width: number; top?: number; bottom?: number } | null>(null);
  const calificacionTriggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const calificacionListaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!calificacionAbierta) return;

    const cerrarSiEsAfuera = (e: MouseEvent) => {
      const target = e.target as Node;
      const trigger = calificacionTriggerRefs.current.get(calificacionAbierta.clave);
      if (trigger?.contains(target) || calificacionListaRef.current?.contains(target)) return;
      setCalificacionAbierta(null);
    };
    const cerrar = () => setCalificacionAbierta(null);

    document.addEventListener('mousedown', cerrarSiEsAfuera);
    window.addEventListener('scroll', cerrar, true);
    window.addEventListener('resize', cerrar);
    return () => {
      document.removeEventListener('mousedown', cerrarSiEsAfuera);
      window.removeEventListener('scroll', cerrar, true);
      window.removeEventListener('resize', cerrar);
    };
  }, [calificacionAbierta]);

  // Altura aproximada de la lista ("Sin calificar" + TEA/TEP/TED). Si no entra debajo
  // del botón antes de toparse con el borde inferior de la ventana, se abre hacia arriba
  // (anclada por "bottom" en vez de "top", para no necesitar la altura real de antemano).
  const ALTURA_LISTA_ESTIMADA = 170;

  const toggleCalificacionAbierta = (clave: string) => {
    if (calificacionAbierta?.clave === clave) {
      setCalificacionAbierta(null);
      return;
    }
    const boton = calificacionTriggerRefs.current.get(clave);
    if (!boton) return;
    const rect = boton.getBoundingClientRect();
    const espacioAbajo = window.innerHeight - rect.bottom;

    setCalificacionAbierta(
      espacioAbajo >= ALTURA_LISTA_ESTIMADA
        ? { clave, left: rect.left, width: rect.width, top: rect.bottom + 4 }
        : { clave, left: rect.left, width: rect.width, bottom: window.innerHeight - rect.top + 4 }
    );
  };

  // El back recalcula la regularidad al guardar inasistencias: se vuelve a pedir el estado de las
  // inscripciones y se avisa si alguien pasó a Libre por bajar del 75% de asistencia.
  const refrescarEstados = async () => {
    try {
      const frescas = await apiFetch<Inscripcion[]>('/inscripciones');
      const antes = new Map(inscripciones.map(i => [i.id, i.estado]));
      const nuevosLibres = frescas.filter(i => i.estado === 'Libre' && antes.get(i.id) === 'Regular' && i.cursadaId === cursada?.id);
      setInscripciones(frescas);
      if (nuevosLibres.length > 0) {
        const nombres = nuevosLibres.map(i => {
          const est = estudianteDe(i.estudianteDni);
          return est ? `${est.apellido}, ${est.nombre}` : `DNI ${i.estudianteDni}`;
        });
        mostrarError(`Pasó a Libre por bajar del 75% de asistencia: ${nombres.join('; ')}`);
      }
    } catch { /* si falla el refresco, queda lo que ya se mostraba */ }
  };

  const tieneCambioReal = (inscripcionId: number, val: { calificacion: string; inasistencias: string }): boolean => {
    const carga = cargaDe(inscripcionId);
    const origCalif = calificacionDe(carga);
    const origInasist = inasistenciasDe(carga);
    const origCalifStr = origCalif != null ? String(origCalif) : '';
    const origInasistStr = origInasist != null ? String(origInasist) : '';
    if (periodoActivo?.tipo === 'Intensificacion') {
      return val.calificacion !== origCalifStr && val.calificacion !== '';
    }
    return val.calificacion !== origCalifStr || val.inasistencias !== origInasistStr;
  };

  const hayCambios = Object.entries(inputsCarga).some(([idStr, val]) => {
    const inscripcionId = Number(idStr);
    const inscripcion = inscripcionesDeCursada.find(i => i.id === inscripcionId);
    return Boolean(inscripcion && puedeCargarEnPeriodoActivo(inscripcion) && tieneCambioReal(inscripcionId, val));
  });

  const handleGuardarTodo = async () => {
    if (!periodoActivo || !hayCambios) return;

    const nuevosErrores: Record<number, ErroresCarga> = {};
    let huboErrores = false;

    // Se valida todo primero (sin tocar la red) y recién si no hay errores se manda cada
    // fila real, para no dejar guardados parciales si una fila tiene datos inválidos.
    //
    // Nota: la validación real de estas 3 entidades solo acepta `calificacion`/`inasistencias`
    // como número u omitidos, no `null` — así que vaciar un campo ya cargado no lo persiste
    // como vacío otra vez (la clave simplemente no se manda y el valor anterior queda como está).
    const filasValidas: { inscripcionId: number; calificacion: string; inasistencias: number | null }[] = [];

    Object.keys(inputsCarga).forEach(idStr => {
      const inscripcionId = Number(idStr);
      const inscripcion = inscripcionesDeCursada.find(i => i.id === inscripcionId);
      // Con Intensificación vigente, solo se persiste la carga de quienes están habilitados
      // a intensificar: los inputs de las demás filas ni siquiera se renderizan.
      if (!inscripcion || !puedeCargarEnPeriodoActivo(inscripcion)) return;

      const valores = inputsCarga[inscripcionId];
      if (!tieneCambioReal(inscripcionId, valores)) return;

      const resultado = crearCargaSchema(periodoActivo.tipo, cursada?.cantidadClases ?? 0).safeParse(valores);
      if (!resultado.success) {
        huboErrores = true;
        const errs: ErroresCarga = {};
        resultado.error.issues.forEach(issue => {
          const f = String(issue.path[0]) as keyof ErroresCarga;
          if (!errs[f]) errs[f] = issue.message;
        });
        nuevosErrores[inscripcionId] = errs;
        return;
      }
      nuevosErrores[inscripcionId] = {};
      const inasistencias = valores.inasistencias === '' ? null : Number(valores.inasistencias);
      filasValidas.push({ inscripcionId, calificacion: valores.calificacion, inasistencias });
    });

    setErroresCarga(prev => ({ ...prev, ...nuevosErrores }));
    if (huboErrores) return;

    // Las listas se van armando con lo que el back ya guardó fila por fila, y se vuelcan al estado
    // SIEMPRE (también si una fila falla): así la pantalla refleja lo que quedó guardado.
    let listaValorativa = cargasValorativas;
    let listaNumerica = cargasNumericas;
    let listaIntensificacion = cargasIntensificacion;

    try {
      for (const { inscripcionId, calificacion: calificacionInput, inasistencias } of filasValidas) {
        const inscripcion = inscripcionesDeCursada.find(i => i.id === inscripcionId)!;

        if (periodoActivo.tipo === 'Numerica') {
          const calificacion = calificacionInput === '' ? null : Number(calificacionInput.replace(',', '.'));
          const existente = listaNumerica.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id);
          const body = { inscripcionId, periodoCargaId: periodoActivo.id, ...(calificacion !== null ? { calificacion } : {}), ...(inasistencias !== null ? { inasistencias } : {}) };
          const guardada = existente
            ? await apiFetch<CargaNumerica>(`/cargas-numericas/${existente.id}`, { method: 'PUT', body: JSON.stringify(body) })
            : await apiFetch<CargaNumerica>('/cargas-numericas', { method: 'POST', body: JSON.stringify(body) });
          listaNumerica = [
            ...listaNumerica.filter(c => c.id !== guardada.id),
            { ...guardada, calificacion: calificacion, inasistencias, inscripcion, periodoCarga: periodoActivo },
          ];
        } else if (periodoActivo.tipo === 'Intensificacion') {
          // La calificación final es obligatoria en la carga de Intensificación: sin ella no hay
          // nada que guardar (y una ya cargada se conserva tal cual).
          if (calificacionInput === '') continue;
          const calificacionFinal = Number(calificacionInput);
          const existente = listaIntensificacion.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id);
          const body = { inscripcionId, periodoCargaId: periodoActivo.id, calificacionFinal };
          const guardada = existente
            ? await apiFetch<CargaIntensificacion>(`/cargas-intensificacion/${existente.id}`, { method: 'PUT', body: JSON.stringify(body) })
            : await apiFetch<CargaIntensificacion>('/cargas-intensificacion', { method: 'POST', body: JSON.stringify(body) });
          listaIntensificacion = [
            ...listaIntensificacion.filter(c => c.id !== guardada.id),
            { ...guardada, calificacionFinal, inscripcion, periodoCarga: periodoActivo },
          ];
        } else {
          const calificacion = calificacionInput === '' ? null : (calificacionInput as NotaValorativa);
          const existente = listaValorativa.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id);
          const body = { inscripcionId, periodoCargaId: periodoActivo.id, ...(calificacion !== null ? { calificacion } : {}), ...(inasistencias !== null ? { inasistencias } : {}) };
          const guardada = existente
            ? await apiFetch<CargaValorativa>(`/cargas-valorativas/${existente.id}`, { method: 'PUT', body: JSON.stringify(body) })
            : await apiFetch<CargaValorativa>('/cargas-valorativas', { method: 'POST', body: JSON.stringify(body) });
          listaValorativa = [
            ...listaValorativa.filter(c => c.id !== guardada.id),
            { ...guardada, calificacion, inasistencias, inscripcion, periodoCarga: periodoActivo },
          ];
        }
      }

      setInputsCarga({});
      mostrarToast(TOAST.CARGA_GUARDADA);
      await refrescarEstados();
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar la carga.');
    } finally {
      setCargasValorativas(listaValorativa);
      setCargasNumericas(listaNumerica);
      setCargasIntensificacion(listaIntensificacion);
    }
  };

  // Cursada en la que efectivamente intensifica el inscripto: se definió una única vez al
  // inscribirlo (ver SeleccionCursadaIntensificacionModal), no se elige acá.
  const cursadaIntensificacionNombreDe = (inscripcion?: Inscripcion): string => {
    if (!inscripcion?.cursadaIntensificacionId) return '—';
    const c = cursadas.find(cur => cur.id === inscripcion.cursadaIntensificacionId);
    if (!c) return '—';
    const materiaDeC = materias.find(m => m.id === c.materiaId);
    const cursoDeC = cursos.find(cur => cur.id === c.cursoId);
    return `${materiaDeC?.nombre ?? '—'} · ${cursoDeC ? nombreCurso(cursoDeC) : '—'}`;
  };

  // ── Detalle de inscripto: historial de períodos de carga concluidos + carga de la nota
  // final (no está atada a ningún período puntual, es la nota de la cursada en su conjunto) ──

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

  // Motivo por el que la nota final no se puede cargar todavía (el back lo vuelve a exigir).
  const motivoNotaFinal = (inscripcion: Inscripcion): string | undefined => {
    if (inscripcion.notaFinal != null) return undefined;
    return motivoSinNotaFinal({
      tipo: inscripcion.tipo,
      estado: inscripcion.estado,
      cantidadClases: cursada?.cantidadClases ?? 0,
      cargasNumericas: cargasNumericas.filter(c => c.inscripcionId === inscripcion.id),
      cargasValorativas: cargasValorativas.filter(c => c.inscripcionId === inscripcion.id),
      cargasIntensificacion: cargasIntensificacion.filter(c => c.inscripcionId === inscripcion.id),
    });
  };

  const handleGuardarNotaFinal = async () => {
    // La nota final se carga una única vez: si ya tiene valor, esta pantalla la bloquea
    // (ver soloLecturaNotaFinal en el modal); esto es un resguardo extra por si igual se llega
    // a llamar. Corregirla, si hiciera falta, se hace desde Gestión de Inscripciones.
    if (!inscripcionEnDetalle || inscripcionEnDetalle.notaFinal != null || motivoNotaFinal(inscripcionEnDetalle)) return;

    if (notaFinalInput !== '') {
      if (!SOLO_NUMEROS.test(notaFinalInput) || Number(notaFinalInput) < 1 || Number(notaFinalInput) > 10) {
        setErrorNotaFinal('La nota debe ser entre 1 y 10');
        return;
      }
    }

    // Con el campo vacío no hay nada que cargar: se cierra sin llamar a la API.
    if (notaFinalInput === '') {
      cerrarDetalle();
      return;
    }

    // El estado (Aprobada/Desaprobado) lo calcula el back con el umbral del tipo: 7, o 4 si Intensifica.
    const notaFinal = Number(notaFinalInput);

    try {
      const actualizada = await apiFetch<Inscripcion>(`/inscripciones/${inscripcionEnDetalle.id}/nota-final`, {
        method: 'PATCH',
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

  // Historial de períodos de carga ya concluidos de esta cursada, con la carga (calificación
  // e inasistencias) que le corresponde a esta inscripción en cada uno.
  const periodosResumenDe = (inscripcionId: number): PeriodoCargaResumen[] =>
    periodosTabla.map(periodo => {
      const carga = cargaDeEnPeriodo(inscripcionId, periodo);
      return {
        id: periodo.id,
        descripcion: periodo.descripcion,
        tipo: periodo.tipo,
        calificacion: calificacionDe(carga),
        inasistencias: inasistenciasDe(carga),
      };
    });

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingCursos || loadingCursadas || loadingMaterias || loadingEstudiantes || loadingInscripciones
    || loadingPeriodos || loadingCV || loadingCN || loadingCI || loadingHorarios || loadingPersonal;
  const error   = errorCursos   || errorCursadas   || errorMaterias   || errorEstudiantes   || errorInscripciones
    || errorPeriodos   || errorCV   || errorCN   || errorCI     || errorHorarios   || errorPersonal;
  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  if (!cursada) {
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
            No existe una cursada con el id {cursadaId}.
          </p>
        </div>
      </div>
    );
  }

  // Selector de calificación valorativa (TEA/TEP/TED) con el estilo estándar del sistema.
  const renderSelectorValorativa = (inscripcionId: number, vista: 'd' | 'm') => {
    const clave = `${vista}-${inscripcionId}`;
    const valores = valoresDe(inscripcionId);
    const erroresFila = erroresCarga[inscripcionId] ?? {};
    const abierta = calificacionAbierta?.clave === clave;

    const seleccionar = (valor: string) => {
      handleChangeCarga(inscripcionId, 'calificacion', valor);
      setCalificacionAbierta(null);
    };

    return (
      <div className="relative w-24">
        <button
          type="button"
          ref={el => { if (el) calificacionTriggerRefs.current.set(clave, el); }}
          onClick={() => toggleCalificacionAbierta(clave)}
          style={{ backgroundColor: 'var(--background)' }}
          className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
            erroresFila.calificacion ? 'border-error' : 'border-outline-variant'
          }`}
        >
          <span style={{ color: valores.calificacion ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
            {valores.calificacion || 'Nota'}
          </span>
          <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${abierta ? 'rotate-180' : ''}`}>
            expand_more
          </span>
        </button>

        {abierta && calificacionAbierta && createPortal(
          <div
            ref={calificacionListaRef}
            style={{
              position: 'fixed',
              left: calificacionAbierta.left,
              width: calificacionAbierta.width,
              top: calificacionAbierta.top,
              bottom: calificacionAbierta.bottom,
            }}
            className="z-50 bg-background border border-outline-variant rounded-lg shadow-md"
          >
            <ul>
              <li>
                <button
                  type="button"
                  onClick={() => seleccionar('')}
                  className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                    valores.calificacion === ''
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  Sin calificar
                </button>
              </li>
              {NOTAS_VALORATIVAS_OPCIONES.map(nota => (
                <li key={nota}>
                  <button
                    type="button"
                    onClick={() => seleccionar(nota)}
                    className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                      valores.calificacion === nota
                        ? 'bg-secondary-container text-on-secondary-container font-semibold'
                        : 'text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {nota}
                  </button>
                </li>
              ))}
            </ul>
          </div>,
          document.body
        )}
      </div>
    );
  };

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
            {curso ? `${nombreMateria(cursada.materiaId)} ${curso.nivel}°${curso.nombre}` : nombreMateria(cursada.materiaId)}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Estudiantes inscriptos en esta cursada
          </p>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Profesor a cargo: {profesorACargo ? `${profesorACargo.apellido}, ${profesorACargo.nombre}` : 'Sin asignar'}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Preceptor a cargo: {preceptorACargo ? `${preceptorACargo.apellido}, ${preceptorACargo.nombre}` : 'Sin asignar'}
          </p>
        </div>

        <div className="self-start">
          <BotonExportar ruta="/exportaciones/inscriptos-cursada" parametros={{ cursadaId: cursada.id }} />
        </div>
      </div>

      {/* Aviso de período de carga vigente */}
      {periodoActivo && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container font-body text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[1.25rem] shrink-0">edit_calendar</span>
          {esIntensificacion
            ? `Hay un período de carga vigente (${periodoActivo.descripcion}): podés cargar la calificación final e inasistencias de los estudiantes inscriptos para intensificar esta materia.`
            : `Hay un período de carga vigente (${periodoActivo.descripcion}): podés cargar la calificación e inasistencias de cada estudiante.`}
        </div>
      )}

      {/* Cantidad de clases dictadas */}
      <div className="flex flex-col gap-1.5 w-full max-w-55">
        <label htmlFor="cantidadClases" className="font-label text-label-md text-on-surface-variant">
          Cantidad de clases dictadas
        </label>
        <input
          id="cantidadClases"
          type="text"
          inputMode="numeric"
          value={cantidadClasesInput ?? String(cursada.cantidadClases)}
          onChange={handleCambiarCantidadClases}
          onBlur={handleGuardarCantidadClases}
          disabled={cicloHistorico}
          title={cicloHistorico ? 'No se puede cambiar: ciclo lectivo histórico' : undefined}
          style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
          className="w-full px-3 py-2 rounded-lg border border-outline-variant font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {/* Contador y guardado global */}
      <div className="flex items-center justify-between gap-4 -mt-4 flex-wrap">
        <p className="font-body text-body-sm text-on-surface-variant">
          {inscripcionesDeCursada.length} {inscripcionesDeCursada.length === 1 ? 'inscripto' : 'inscriptos'} en total
        </p>
        {periodoActivo && (
          <button
            onClick={handleGuardarTodo}
            disabled={!hayCambios}
            className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
          >
            <span className="material-symbols-outlined text-[1.25rem]">save</span>
            Guardar cambios
          </button>
        )}
      </div>

      {/* Listado */}
      {inscripcionesDeCursada.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Todavía no hay estudiantes inscriptos en esta cursada.
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto scrollbar-custom">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estudiante</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Tipo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">% Asistencia</th>
                  {periodoActivo && (
                    <>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Calificación</th>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Inasistencias Totales</th>
                    </>
                  )}
                  <th className="w-16 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {inscripcionesDeCursada.map(inscripcion => {
                  const estudiante = estudianteDe(inscripcion.estudianteDni);
                  const valores = valoresDe(inscripcion.id);
                  const erroresFila = erroresCarga[inscripcion.id] ?? {};
                  const elegible = puedeCargarEnPeriodoActivo(inscripcion);
                  return (
                    <tr key={inscripcion.id} className="hover:bg-surface-container-high transition-colors duration-150">
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">
                        {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                          {inscripcion.tipo}
                        </span>
                        {inscripcion.tipo === 'Intensifica' && (
                          <p className="font-body text-xs text-on-surface-variant mt-1">
                            Intensifica: {cursadaIntensificacionNombreDe(inscripcion)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <EstadoBadge estado={inscripcion.estado} />
                      </td>
                      <td className="px-4 py-3">
                        <PorcentajeAsistencia porcentaje={calcularPorcentajeAsistencia(inscripcion.id)} />
                      </td>
                      {periodoActivo && (
                        <>
                            <td className="px-4 py-3">
                              {elegible ? (
                                <div className="flex flex-col gap-1">
                                  {periodoActivo.tipo === 'Valorativa' ? renderSelectorValorativa(inscripcion.id, 'd') : (
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={valores.calificacion}
                                      onChange={e => handleChangeCarga(inscripcion.id, 'calificacion', e.target.value)}
                                      placeholder="Nota"
                                      style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                                      className={`w-20 px-2 py-1.5 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                                        erroresFila.calificacion ? 'border-error' : 'border-outline-variant'
                                      }`}
                                    />
                                  )}
                                  {erroresFila.calificacion && (
                                    <span className="font-body text-xs text-error">{erroresFila.calificacion}</span>
                                  )}
                                </div>
                              ) : (
                                <span className="font-body text-body-sm text-on-surface-variant">
                                  {inscripcion.tipo === 'Oyente' ? 'Oyente: sin calificación' : '—'}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {elegible ? (
                                <div className="flex flex-col gap-1">
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={valores.inasistencias}
                                    onChange={e => handleChangeCarga(inscripcion.id, 'inasistencias', e.target.value)}
                                    placeholder="Inasist."
                                    style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                                    className={`w-20 px-2 py-1.5 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                                      erroresFila.inasistencias ? 'border-error' : 'border-outline-variant'
                                    }`}
                                  />
                                  {erroresFila.inasistencias && (
                                    <span className="font-body text-xs text-error">{erroresFila.inasistencias}</span>
                                  )}
                                </div>
                              ) : (
                                <span className="font-body text-body-sm text-on-surface-variant">—</span>
                              )}
                            </td>
                          </>
                      )}
                      <td className="px-4 py-3">
                        <button
                          onClick={() => abrirDetalle(inscripcion)}
                          title="Cargar nota final"
                          aria-label="Cargar nota final"
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">note_alt</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
            <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {inscripcionesDeCursada.length} {inscripcionesDeCursada.length === 1 ? 'inscripto' : 'inscriptos'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {inscripcionesDeCursada.map(inscripcion => {
              const estudiante = estudianteDe(inscripcion.estudianteDni);
              const valores = valoresDe(inscripcion.id);
              const erroresFila = erroresCarga[inscripcion.id] ?? {};
              const elegible = puedeCargarEnPeriodoActivo(inscripcion);
              return (
                <TarjetaMobile
                key={inscripcion.id}
                info={
                  <p className="font-body text-body-sm text-on-surface font-medium">
                      {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                    </p>
                }
                acciones={
                  <>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                        {inscripcion.tipo}
                      </span>
                      <button
                        onClick={() => abrirDetalle(inscripcion)}
                        title="Cargar nota final"
                        aria-label="Cargar nota final"
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">note_alt</span>
                      </button>
                  </>
                }
              >
                  {inscripcion.tipo === 'Intensifica' && (
                    <p className="font-body text-xs text-on-surface-variant -mt-2">
                      Intensifica: {cursadaIntensificacionNombreDe(inscripcion)}
                    </p>
                  )}
                  <div className="flex items-center gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                    <EstadoBadge estado={inscripcion.estado} />
                    <PorcentajeAsistencia porcentaje={calcularPorcentajeAsistencia(inscripcion.id)} />
                  </div>
                  {periodoActivo && (
                    elegible ? (
                      <div className="flex flex-col gap-3 border-t border-outline-variant pt-3">
                        <div className="flex flex-col gap-1">
                          <label className="font-label text-label-md text-on-surface-variant">Calificación</label>
                          {periodoActivo.tipo === 'Valorativa' ? renderSelectorValorativa(inscripcion.id, 'm') : (
                            <input
                              type="text"
                              inputMode="numeric"
                              value={valores.calificacion}
                              onChange={e => handleChangeCarga(inscripcion.id, 'calificacion', e.target.value)}
                              placeholder="Nota"
                              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                              className={`w-20 px-2 py-1.5 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                                erroresFila.calificacion ? 'border-error' : 'border-outline-variant'
                              }`}
                            />
                          )}
                          {erroresFila.calificacion && (
                            <span className="font-body text-xs text-error">{erroresFila.calificacion}</span>
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="font-label text-label-md text-on-surface-variant">Inasistencias Totales</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={valores.inasistencias}
                            onChange={e => handleChangeCarga(inscripcion.id, 'inasistencias', e.target.value)}
                            placeholder="Inasist."
                            style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                            className={`w-20 px-2 py-1.5 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                              erroresFila.inasistencias ? 'border-error' : 'border-outline-variant'
                            }`}
                          />
                          {erroresFila.inasistencias && (
                            <span className="font-body text-xs text-error">{erroresFila.inasistencias}</span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="font-body text-xs text-on-surface-variant border-t border-outline-variant pt-3">
                        No está inscripto para intensificar en este período.
                      </p>
                    )
                  )}
                
              </TarjetaMobile>
              );
            })}
          </div>
        </>
      )}

      {/* Modal de detalle: historial de períodos de carga concluidos + carga de la nota final */}
      {inscripcionEnDetalle && estudianteEnDetalle && (
        <DetalleInscripcionModal
          estudiante={estudianteEnDetalle}
          notaFinal={notaFinalInput}
          errorNotaFinal={errorNotaFinal}
          porcentajeAsistencia={calcularPorcentajeAsistencia(inscripcionEnDetalle.id)}
          periodos={periodosResumenDe(inscripcionEnDetalle.id)}
          soloLecturaNotaFinal={inscripcionEnDetalle.notaFinal != null}
          motivoBloqueoNotaFinal={motivoNotaFinal(inscripcionEnDetalle)}
          onClose={cerrarDetalle}
          onChangeNotaFinal={valor => { setNotaFinalInput(valor); setErrorNotaFinal(undefined); }}
          onGuardarNotaFinal={handleGuardarNotaFinal}
        />
      )}

    </div>
  );
}

export default InscriptosCursada;
