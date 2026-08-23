import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../hooks/useToast';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { Estudiante } from '../types/Estudiante';
import type { Inscripcion } from '../types/Inscripcion';
import type { PeriodoCarga } from '../types/PeriodoCarga';
import type { CargaValorativa, NotaValorativa } from '../types/CargaValorativa';
import type { CargaNumerica } from '../types/CargaNumerica';
import type { CargaIntensificacion } from '../types/CargaIntensificacion';
import type { ErroresCarga } from '../types/formTypes/cargaFormTypes';
import { crearCargaSchema } from '../types/schemas/cargaSchema';
import { NOTAS_VALORATIVAS_OPCIONES } from '../constants/cargaForm';
import { estaVigente, diasHasta } from '../constants/fechas';
import { SOLO_NUMEROS } from '../constants/regexPatterns';
import { useCargaIntensificacionModal } from '../hooks/useCargaIntensificacionModal';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstadoCarga from '../components/elements/EstadoCarga';
import DetalleInscripcionModal, { type PeriodoCargaResumen } from '../components/modals/DetalleInscripcionModal';
import CargaIntensificacionModal, { type CursadaOpcion } from '../components/modals/CargaIntensificacionModal';
import { TOAST } from '../constants/toastMessages';

// Vista de solo lectura respecto de las inscripciones: no permite agregarlas, editarlas
// ni eliminarlas. Lo único editable acá es la carga de calificaciones/inasistencias del
// período de carga vigente (si lo hay, en línea, con un guardado global) y la cantidad
// de clases dictadas de la cursada.
function InscriptosCursada() {
  const { cursadaId } = useParams<{ cursadaId: string }>();
  const navigate = useNavigate();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: cursadasData, setData: setCursadas, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useFetch<Estudiante[]>('/data/estudiantes.json');
  const { data: inscripcionesData, setData: setInscripciones, loading: loadingInscripciones, error: errorInscripciones } = useFetch<Inscripcion[]>('/data/inscripciones.json');
  const { data: periodosData, loading: loadingPeriodos, error: errorPeriodos } = useFetch<PeriodoCarga[]>('/data/periodosCarga.json');
  const { data: cargasValorativasData, setData: setCargasValorativas, loading: loadingCV, error: errorCV } = useFetch<CargaValorativa[]>('/data/cargasValorativas.json');
  const { data: cargasNumericasData, setData: setCargasNumericas, loading: loadingCN, error: errorCN } = useFetch<CargaNumerica[]>('/data/cargasNumericas.json');
  const { data: cargasIntensificacionData, setData: setCargasIntensificacion, loading: loadingCI, error: errorCI } = useFetch<CargaIntensificacion[]>('/data/cargasIntensificacion.json');

  const cursos = cursosData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const estudiantes = estudiantesData ?? [];
  const inscripciones = inscripcionesData ?? [];
  const periodos = periodosData ?? [];
  const cargasValorativas = cargasValorativasData ?? [];
  const cargasNumericas = cargasNumericasData ?? [];
  const cargasIntensificacion = cargasIntensificacionData ?? [];

  const cursada = cursadas.find(c => String(c.id) === cursadaId);
  const curso = cursada ? cursos.find(c => c.id === cursada.cursoId) : undefined;

  // El período de carga vigente es el que, para el ciclo lectivo de esta cursada,
  // tiene hoy dentro de su rango de fechas. Solo puede haber uno a la vez.
  const periodoActivo = cursada
    ? periodos.find(p => p.cicloLectivoId === cursada.cicloLectivoId && estaVigente(p.fechaIni, p.fechaFin))
    : undefined;

  // La carga de intensificación solo habilita cargar nota a los inscriptos para intensificar
  // (a diferencia de la numérica/valorativa, que habilita a cualquier inscripto de la cursada).
  const esIntensificacion = periodoActivo?.tipo === 'Intensificacion';

  const cargaIntensificacionDe = (inscripcionId: number): CargaIntensificacion | undefined =>
    periodoActivo ? cargasIntensificacion.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id) : undefined;

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const estudianteDe = (dni: number) => estudiantes.find(e => e.dni === dni);

  const inscripcionesDeCursada = cursada ? inscripciones.filter(i => i.cursadaId === cursada.id) : [];

  // Todos los períodos de carga del ciclo lectivo de esta cursada, del más reciente al más antiguo.
  const periodosDeCiclo = cursada
    ? [...periodos].filter(p => p.cicloLectivoId === cursada.cicloLectivoId).sort((a, b) => b.fechaIni.localeCompare(a.fechaIni))
    : [];

  const cargaDeEnPeriodo = (inscripcionId: number, periodo?: PeriodoCarga): CargaValorativa | CargaNumerica | undefined => {
    if (!periodo) return undefined;
    return periodo.tipo === 'Numerica'
      ? cargasNumericas.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodo.id)
      : cargasValorativas.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodo.id);
  };

  const cargaDe = (inscripcionId: number): CargaValorativa | CargaNumerica | undefined =>
    cargaDeEnPeriodo(inscripcionId, periodoActivo);

  // El % de asistencia se calcula con las inasistencias del período de carga más reciente
  // que tenga datos cargados, sobre el total de clases dictadas en la cursada.
  const calcularPorcentajeAsistencia = (inscripcionId: number): number | null => {
    if (!cursada || cursada.cantidadClases <= 0) return null;
    const ultimaCarga = periodosDeCiclo
      .map(periodo => cargaDeEnPeriodo(inscripcionId, periodo))
      .find(carga => carga?.inasistencias != null);
    if (!ultimaCarga || ultimaCarga.inasistencias == null) return null;
    const asistencias = cursada.cantidadClases - ultimaCarga.inasistencias;
    return Math.round((asistencias / cursada.cantidadClases) * 100);
  };

  // Solo los períodos que ya terminaron (su fecha de fin ya pasó), no el vigente ni futuros.
  const periodosPreviosDe = (inscripcionId: number): PeriodoCargaResumen[] =>
    periodosDeCiclo
      .filter(periodo => diasHasta(periodo.fechaFin) < 0)
      .map(periodo => {
        const carga = cargaDeEnPeriodo(inscripcionId, periodo);
        return {
          id: periodo.id,
          descripcion: periodo.descripcion,
          calificacion: carga?.calificacion ?? null,
          inasistencias: carga?.inasistencias ?? null,
        };
      });

  // ── Cantidad de clases dictadas ─────────────────────────────────────────────

  const handleCambiarCantidadClases = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!cursada) return;
    const digitos = e.target.value.replace(/\D/g, '');
    const cantidad = digitos === '' ? 0 : Number(digitos);
    setCursadas(prev => (prev ?? []).map(c => (c.id === cursada.id ? { ...c, cantidadClases: cantidad } : c)));
  };

  // ── Carga en línea de calificación e inasistencias ──────────────────────────
  // Ni la calificación ni las inasistencias son obligatorias: se puede guardar con
  // alguno de los dos (o ambos) en null. El guardado es global: un único botón
  // persiste los cambios pendientes de todos los estudiantes a la vez.

  const { mostrarToast } = useToast();
  const [inputsCarga, setInputsCarga] = useState<Record<number, { calificacion: string; inasistencias: string }>>({});
  const [erroresCarga, setErroresCarga] = useState<Record<number, ErroresCarga>>({});

  const valoresDe = (inscripcionId: number) => {
    const carga = cargaDe(inscripcionId);
    return inputsCarga[inscripcionId] ?? {
      calificacion: carga?.calificacion != null ? String(carga.calificacion) : '',
      inasistencias: carga?.inasistencias != null ? String(carga.inasistencias) : '',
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

  const handleGuardarTodo = () => {
    if (!periodoActivo) return;

    let listaValorativa = cargasValorativas;
    let listaNumerica = cargasNumericas;
    const nuevosErrores: Record<number, ErroresCarga> = {};
    let huboErrores = false;

    Object.keys(inputsCarga).forEach(idStr => {
      const inscripcionId = Number(idStr);
      const valores = inputsCarga[inscripcionId];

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

      if (periodoActivo.tipo === 'Numerica') {
        const calificacion = valores.calificacion === '' ? null : Number(valores.calificacion);
        const existente = listaNumerica.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id);
        listaNumerica = existente
          ? listaNumerica.map(c => (c.id === existente.id ? { ...c, calificacion, inasistencias } : c))
          : [...listaNumerica, {
              id: listaNumerica.length > 0 ? Math.max(...listaNumerica.map(c => c.id)) + 1 : 1,
              inscripcionId, periodoCargaId: periodoActivo.id, calificacion, inasistencias,
            }];
      } else {
        const calificacion = valores.calificacion === '' ? null : (valores.calificacion as NotaValorativa);
        const existente = listaValorativa.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id);
        listaValorativa = existente
          ? listaValorativa.map(c => (c.id === existente.id ? { ...c, calificacion, inasistencias } : c))
          : [...listaValorativa, {
              id: listaValorativa.length > 0 ? Math.max(...listaValorativa.map(c => c.id)) + 1 : 1,
              inscripcionId, periodoCargaId: periodoActivo.id, calificacion, inasistencias,
            }];
      }
    });

    setErroresCarga(prev => ({ ...prev, ...nuevosErrores }));
    if (huboErrores) return;

    setCargasValorativas(listaValorativa);
    setCargasNumericas(listaNumerica);
    setInputsCarga({});
    mostrarToast(TOAST.CARGA_GUARDADA);
  };

  // ── Detalle de inscripto (modal de solo lectura, salvo la nota final) ───────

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

  const handleGuardarNotaFinal = () => {
    if (!inscripcionEnDetalle) return;

    if (notaFinalInput !== '') {
      if (!SOLO_NUMEROS.test(notaFinalInput) || Number(notaFinalInput) < 1 || Number(notaFinalInput) > 10) {
        setErrorNotaFinal('La nota debe ser entre 1 y 10');
        return;
      }
    }

    const notaFinal = notaFinalInput === '' ? null : Number(notaFinalInput);
    setInscripciones(prev => (prev ?? []).map(i => (i.id === inscripcionEnDetalle.id ? { ...i, notaFinal } : i)));
    mostrarToast(TOAST.NOTA_FINAL_GUARDADA);
    cerrarDetalle();
  };

  // ── Carga de intensificación (modal aparte: solo para inscriptos tipo "Intensifica",
  // y la nota queda asociada a la cursada donde efectivamente se intensificó) ─────────

  const {
    modalAbierto: modalIntensificacionAbierto,
    inscripcionId: inscripcionIdIntensificacion,
    form: formIntensificacion,
    errores: erroresIntensificacion,
    abrirModal: abrirModalIntensificacion,
    cerrarModal: cerrarModalIntensificacion,
    handleChange: handleChangeIntensificacion,
    validarForm: validarFormIntensificacion,
  } = useCargaIntensificacionModal();

  const inscripcionEnIntensificacion = inscripcionesDeCursada.find(i => i.id === inscripcionIdIntensificacion);
  const estudianteEnIntensificacion = inscripcionEnIntensificacion ? estudianteDe(inscripcionEnIntensificacion.estudianteDni) : undefined;

  const abrirCargaIntensificacion = (inscripcion: Inscripcion) => {
    abrirModalIntensificacion(inscripcion.id, cargaIntensificacionDe(inscripcion.id));
  };

  const handleGuardarCargaIntensificacion = () => {
    if (!validarFormIntensificacion() || inscripcionIdIntensificacion === null || !periodoActivo) return;

    const cursadaIdSeleccionada = Number(formIntensificacion.cursadaId);
    const calificacionFinal = Number(formIntensificacion.calificacionFinal);
    const existente = cargaIntensificacionDe(inscripcionIdIntensificacion);

    setCargasIntensificacion(prev => {
      const lista = prev ?? [];
      if (existente) {
        return lista.map(c => (c.id === existente.id ? { ...c, cursadaId: cursadaIdSeleccionada, calificacionFinal } : c));
      }
      const proximoId = lista.length > 0 ? Math.max(...lista.map(c => c.id)) + 1 : 1;
      return [...lista, {
        id: proximoId,
        inscripcionId: inscripcionIdIntensificacion,
        periodoCargaId: periodoActivo.id,
        cursadaId: cursadaIdSeleccionada,
        calificacionFinal,
      }];
    });

    cerrarModalIntensificacion();
    mostrarToast(TOAST.CARGA_INTENSIFICACION_GUARDADA);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingCursos || loadingCursadas || loadingMaterias || loadingEstudiantes || loadingInscripciones
    || loadingPeriodos || loadingCV || loadingCN || loadingCI;
  const error   = errorCursos   || errorCursadas   || errorMaterias   || errorEstudiantes   || errorInscripciones
    || errorPeriodos   || errorCV   || errorCN   || errorCI;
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

  // Cursadas donde se puede haber intensificado esta materia: mismo ciclo lectivo, misma
  // materia, en cualquier curso (la intensificación puede haber ocurrido en otra cursada
  // distinta de esta, ver relación CargaIntensificacion-Cursada).
  const cursadasParaIntensificar: CursadaOpcion[] = cursadas
    .filter(c => c.materiaId === cursada.materiaId && c.cicloLectivoId === cursada.cicloLectivoId)
    .map(c => {
      const materiaDeC = materias.find(m => m.id === c.materiaId);
      const cursoDeC = cursos.find(cur => cur.id === c.cursoId);
      return {
        id: c.id,
        materiaNombre: materiaDeC?.nombre ?? '—',
        cursoNombre: cursoDeC ? nombreCurso(cursoDeC) : '—',
      };
    });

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
        </div>
      </div>

      {/* Aviso de período de carga vigente */}
      {periodoActivo && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container font-body text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[1.25rem] shrink-0">edit_calendar</span>
          {esIntensificacion
            ? `Hay un período de carga vigente (${periodoActivo.descripcion}): podés cargar la calificación final de los estudiantes inscriptos para intensificar esta materia.`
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
          value={String(cursada.cantidadClases)}
          onChange={handleCambiarCantidadClases}
          style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
          className="w-full px-3 py-2 rounded-lg border border-outline-variant font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150"
        />
      </div>

      {/* Contador y guardado global */}
      <div className="flex items-center justify-between gap-4 -mt-4 flex-wrap">
        <p className="font-body text-body-sm text-on-surface-variant">
          {inscripcionesDeCursada.length} {inscripcionesDeCursada.length === 1 ? 'inscripto' : 'inscriptos'} en total
        </p>
        {periodoActivo && !esIntensificacion && (
          <button
            onClick={handleGuardarTodo}
            className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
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
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estudiante</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Tipo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  <th className="w-full"></th>
                  {periodoActivo && (
                    esIntensificacion ? (
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Calificación Final</th>
                    ) : (
                      <>
                        <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Calificación</th>
                        <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Inasistencias Totales</th>
                      </>
                    )
                  )}
                  <th className="w-16 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {inscripcionesDeCursada.map(inscripcion => {
                  const estudiante = estudianteDe(inscripcion.estudianteDni);
                  const valores = valoresDe(inscripcion.id);
                  const erroresFila = erroresCarga[inscripcion.id] ?? {};
                  const cargaIntensif = esIntensificacion ? cargaIntensificacionDe(inscripcion.id) : undefined;
                  return (
                    <tr key={inscripcion.id} className="hover:bg-surface-container-high transition-colors duration-150">
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">
                        {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                          {inscripcion.tipo}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <EstadoBadge estado={inscripcion.estado} />
                      </td>
                      <td></td>
                      {periodoActivo && (
                        esIntensificacion ? (
                          <td className="px-4 py-3">
                            {inscripcion.tipo !== 'Intensifica' ? (
                              <span className="font-body text-body-sm text-on-surface-variant">No aplica</span>
                            ) : cargaIntensif ? (
                              <div className="flex items-center gap-2">
                                <span className="font-body text-body-sm text-on-surface font-medium">{cargaIntensif.calificacionFinal}</span>
                                <button
                                  onClick={() => abrirCargaIntensificacion(inscripcion)}
                                  title="Editar calificación de intensificación"
                                  className="cursor-pointer p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                                >
                                  <span className="material-symbols-outlined text-[1.1rem]">edit</span>
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => abrirCargaIntensificacion(inscripcion)}
                                className="cursor-pointer flex items-center gap-xs px-3 py-1.5 rounded-lg border border-outline-variant text-on-surface-variant font-label text-label-md hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                              >
                                <span className="material-symbols-outlined text-[1.1rem]">post_add</span>
                                Cargar nota
                              </button>
                            )}
                          </td>
                        ) : (
                          <>
                            <td className="px-4 py-3">
                              <div className="flex flex-col gap-1">
                                {periodoActivo.tipo === 'Numerica' ? (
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
                                ) : renderSelectorValorativa(inscripcion.id, 'd')}
                                {erroresFila.calificacion && (
                                  <span className="font-body text-xs text-error">{erroresFila.calificacion}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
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
                            </td>
                          </>
                        )
                      )}
                      <td className="px-4 py-3">
                        <button
                          onClick={() => abrirDetalle(inscripcion)}
                          title="Ver detalle"
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
              const cargaIntensif = esIntensificacion ? cargaIntensificacionDe(inscripcion.id) : undefined;
              return (
                <div
                  key={inscripcion.id}
                  className="bg-background rounded-xl border border-outline-variant shadow-sm p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <p className="font-body text-body-sm text-on-surface font-medium">
                      {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                        {inscripcion.tipo}
                      </span>
                      <button
                        onClick={() => abrirDetalle(inscripcion)}
                        title="Ver detalle"
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                    <EstadoBadge estado={inscripcion.estado} />
                  </div>
                  {periodoActivo && (
                    esIntensificacion ? (
                      <div className="flex flex-col gap-1.5 border-t border-outline-variant pt-3">
                        <label className="font-label text-label-md text-on-surface-variant">Calificación Final</label>
                        {inscripcion.tipo !== 'Intensifica' ? (
                          <span className="font-body text-body-sm text-on-surface-variant">No aplica</span>
                        ) : cargaIntensif ? (
                          <div className="flex items-center gap-2">
                            <span className="font-body text-body-sm text-on-surface font-medium">{cargaIntensif.calificacionFinal}</span>
                            <button
                              onClick={() => abrirCargaIntensificacion(inscripcion)}
                              title="Editar calificación de intensificación"
                              className="cursor-pointer p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                            >
                              <span className="material-symbols-outlined text-[1.1rem]">edit</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => abrirCargaIntensificacion(inscripcion)}
                            className="cursor-pointer w-fit flex items-center gap-xs px-3 py-1.5 rounded-lg border border-outline-variant text-on-surface-variant font-label text-label-md hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          >
                            <span className="material-symbols-outlined text-[1.1rem]">post_add</span>
                            Cargar nota
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 border-t border-outline-variant pt-3">
                        <div className="flex flex-col gap-1">
                          <label className="font-label text-label-md text-on-surface-variant">Calificación</label>
                          {periodoActivo.tipo === 'Numerica' ? (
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
                          ) : renderSelectorValorativa(inscripcion.id, 'm')}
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
                    )
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modal de detalle del inscripto */}
      {inscripcionEnDetalle && estudianteEnDetalle && (
        <DetalleInscripcionModal
          estudiante={estudianteEnDetalle}
          notaFinal={notaFinalInput}
          errorNotaFinal={errorNotaFinal}
          porcentajeAsistencia={calcularPorcentajeAsistencia(inscripcionEnDetalle.id)}
          periodos={periodosPreviosDe(inscripcionEnDetalle.id)}
          onClose={cerrarDetalle}
          onChangeNotaFinal={valor => { setNotaFinalInput(valor); setErrorNotaFinal(undefined); }}
          onGuardarNotaFinal={handleGuardarNotaFinal}
        />
      )}

      {/* Modal de carga de intensificación */}
      {modalIntensificacionAbierto && estudianteEnIntensificacion && (
        <CargaIntensificacionModal
          estudianteNombre={`${estudianteEnIntensificacion.apellido}, ${estudianteEnIntensificacion.nombre}`}
          cursadasDisponibles={cursadasParaIntensificar}
          form={formIntensificacion}
          errores={erroresIntensificacion}
          onClose={cerrarModalIntensificacion}
          onGuardar={handleGuardarCargaIntensificacion}
          onChange={handleChangeIntensificacion}
        />
      )}

    </div>
  );
}

export default InscriptosCursada;
