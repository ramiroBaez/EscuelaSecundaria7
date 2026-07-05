import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../hooks/useToast';
import type { Curso } from '../types/Curso';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { EstudianteListado } from '../types/EstudianteListado';
import type { Inscripcion } from '../types/Inscripcion';
import type { PeriodoCarga } from '../types/PeriodoCarga';
import type { CargaConceptual, NotaConceptual } from '../types/CargaConceptual';
import type { CargaNumerica } from '../types/CargaNumerica';
import type { ErroresCarga } from '../types/formTypes/cargaFormTypes';
import { crearCargaSchema } from '../types/schemas/cargaSchema';
import { NOTAS_CONCEPTUALES_OPCIONES } from '../constants/cargaForm';
import { estaVigente } from '../constants/fechas';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstadoCarga from '../components/elements/EstadoCarga';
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
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useFetch<EstudianteListado[]>('/data/estudiantes_listado.json');
  const { data: inscripcionesData, loading: loadingInscripciones, error: errorInscripciones } = useFetch<Inscripcion[]>('/data/inscripciones.json');
  const { data: periodosData, loading: loadingPeriodos, error: errorPeriodos } = useFetch<PeriodoCarga[]>('/data/periodosCarga.json');
  const { data: cargasConceptualesData, setData: setCargasConceptuales, loading: loadingCC, error: errorCC } = useFetch<CargaConceptual[]>('/data/cargasConceptuales.json');
  const { data: cargasNumericasData, setData: setCargasNumericas, loading: loadingCN, error: errorCN } = useFetch<CargaNumerica[]>('/data/cargasNumericas.json');

  const cursos = cursosData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const estudiantes = estudiantesData ?? [];
  const inscripciones = inscripcionesData ?? [];
  const periodos = periodosData ?? [];
  const cargasConceptuales = cargasConceptualesData ?? [];
  const cargasNumericas = cargasNumericasData ?? [];

  const cursada = cursadas.find(c => String(c.id) === cursadaId);
  const curso = cursada ? cursos.find(c => c.id === cursada.cursoId) : undefined;

  // El período de carga vigente es el que, para el ciclo lectivo de esta cursada,
  // tiene hoy dentro de su rango de fechas. Solo puede haber uno a la vez.
  const periodoActivo = cursada
    ? periodos.find(p => p.cicloLectivoId === cursada.cicloLectivoId && estaVigente(p.fechaIni, p.fechaFin))
    : undefined;

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const estudianteDe = (legajo: number) => estudiantes.find(e => e.legajo === legajo);

  const inscripcionesDeCursada = cursada ? inscripciones.filter(i => i.cursadaId === cursada.id) : [];

  const cargaDe = (inscripcionId: number): CargaConceptual | CargaNumerica | undefined => {
    if (!periodoActivo) return undefined;
    return periodoActivo.tipo === 'Numérica'
      ? cargasNumericas.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id)
      : cargasConceptuales.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id);
  };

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
  const [calificacionAbiertaId, setCalificacionAbiertaId] = useState<string | null>(null);
  const calificacionRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (calificacionAbiertaId === null) return;
      const el = calificacionRefs.current.get(calificacionAbiertaId);
      if (el && !el.contains(e.target as Node)) setCalificacionAbiertaId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [calificacionAbiertaId]);

  const handleGuardarTodo = () => {
    if (!periodoActivo) return;

    let listaConceptual = cargasConceptuales;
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

      if (periodoActivo.tipo === 'Numérica') {
        const calificacion = valores.calificacion === '' ? null : Number(valores.calificacion);
        const existente = listaNumerica.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id);
        listaNumerica = existente
          ? listaNumerica.map(c => (c.id === existente.id ? { ...c, calificacion, inasistencias } : c))
          : [...listaNumerica, {
              id: listaNumerica.length > 0 ? Math.max(...listaNumerica.map(c => c.id)) + 1 : 1,
              inscripcionId, periodoCargaId: periodoActivo.id, calificacion, inasistencias,
            }];
      } else {
        const calificacion = valores.calificacion === '' ? null : (valores.calificacion as NotaConceptual);
        const existente = listaConceptual.find(c => c.inscripcionId === inscripcionId && c.periodoCargaId === periodoActivo.id);
        listaConceptual = existente
          ? listaConceptual.map(c => (c.id === existente.id ? { ...c, calificacion, inasistencias } : c))
          : [...listaConceptual, {
              id: listaConceptual.length > 0 ? Math.max(...listaConceptual.map(c => c.id)) + 1 : 1,
              inscripcionId, periodoCargaId: periodoActivo.id, calificacion, inasistencias,
            }];
      }
    });

    setErroresCarga(prev => ({ ...prev, ...nuevosErrores }));
    if (huboErrores) return;

    setCargasConceptuales(listaConceptual);
    setCargasNumericas(listaNumerica);
    setInputsCarga({});
    mostrarToast(TOAST.CARGA_GUARDADA);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingCursos || loadingCursadas || loadingMaterias || loadingEstudiantes || loadingInscripciones
    || loadingPeriodos || loadingCC || loadingCN;
  const error   = errorCursos   || errorCursadas   || errorMaterias   || errorEstudiantes   || errorInscripciones
    || errorPeriodos   || errorCC   || errorCN;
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

  // Selector de calificación conceptual (TEA/TEP/TED) con el estilo estándar del sistema.
  const renderSelectorConceptual = (inscripcionId: number, vista: 'd' | 'm') => {
    const clave = `${vista}-${inscripcionId}`;
    const valores = valoresDe(inscripcionId);
    const erroresFila = erroresCarga[inscripcionId] ?? {};
    const abierta = calificacionAbiertaId === clave;

    const seleccionar = (valor: string) => {
      handleChangeCarga(inscripcionId, 'calificacion', valor);
      setCalificacionAbiertaId(null);
    };

    return (
      <div
        ref={el => { if (el) calificacionRefs.current.set(clave, el); }}
        className="relative w-24"
      >
        <button
          type="button"
          onClick={() => setCalificacionAbiertaId(prev => (prev === clave ? null : clave))}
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

        <div
          className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
            abierta ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
          }`}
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
            {NOTAS_CONCEPTUALES_OPCIONES.map(nota => (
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
        </div>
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
            {curso ? `${nombreMateria(cursada.materiaId)} ${curso.nivel}°${curso.division}` : nombreMateria(cursada.materiaId)}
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
          Hay un período de carga vigente ({periodoActivo.descripcion}): podés cargar la calificación e inasistencias de cada estudiante.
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
        {periodoActivo && (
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
                    <>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Calificación</th>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Inasistencias</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {inscripcionesDeCursada.map(inscripcion => {
                  const estudiante = estudianteDe(inscripcion.legajoEstudiante);
                  const valores = valoresDe(inscripcion.id);
                  const erroresFila = erroresCarga[inscripcion.id] ?? {};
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
                        <>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1">
                              {periodoActivo.tipo === 'Numérica' ? (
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
                              ) : renderSelectorConceptual(inscripcion.id, 'd')}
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
                      )}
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
              const estudiante = estudianteDe(inscripcion.legajoEstudiante);
              const valores = valoresDe(inscripcion.id);
              const erroresFila = erroresCarga[inscripcion.id] ?? {};
              return (
                <div
                  key={inscripcion.id}
                  className="bg-background rounded-xl border border-outline-variant shadow-sm p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <p className="font-body text-body-sm text-on-surface font-medium">
                      {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                    </p>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                      {inscripcion.tipo}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                    <EstadoBadge estado={inscripcion.estado} />
                  </div>
                  {periodoActivo && (
                    <div className="flex flex-col gap-3 border-t border-outline-variant pt-3">
                      <div className="flex flex-col gap-1">
                        <label className="font-label text-label-md text-on-surface-variant">Calificación</label>
                        {periodoActivo.tipo === 'Numérica' ? (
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
                        ) : renderSelectorConceptual(inscripcion.id, 'm')}
                        {erroresFila.calificacion && (
                          <span className="font-body text-xs text-error">{erroresFila.calificacion}</span>
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="font-label text-label-md text-on-surface-variant">Inasistencias</label>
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
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

    </div>
  );
}

export default InscriptosCursada;
