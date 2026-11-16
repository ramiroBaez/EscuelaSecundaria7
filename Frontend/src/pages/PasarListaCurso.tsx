import { Fragment, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useToast } from '../hooks/useToast';
import { useMatriculadosDeCurso } from '../hooks/useMatriculadosDeCurso';
import { useAccionUnica } from '../hooks/useAccionUnica';
import { apiFetch, ApiError } from '../services/api';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Estudiante } from '../types/Estudiante';
import { tipoAsistenciaLabel, type AsistenciaInstitucional, type TipoAsistencia } from '../types/AsistenciaInstitucional';
import type { Inscripcion } from '../types/Inscripcion';
import type { Cursada } from '../types/Cursada';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { Aula } from '../types/Aula';
import type { Materia } from '../types/Materia';
import EstadoCarga from '../components/elements/EstadoCarga';
import { formatFecha, hoyISO } from '../constants/fechas';
import { DIAS_SEMANA_OPCIONES } from '../constants/bloqueHorarioForm';
import { ACCION_INSCRIPCION } from '../constants/inscripcionForm';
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
  const { mostrarToast, mostrarError } = useToast();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useApiFetch<Curso[]>('/cursos');
  const { data: asistenciasData, setData: setAsistencias, loading: loadingAsistencias, error: errorAsistencias } = useApiFetch<AsistenciaInstitucional[]>('/asistencias-institucionales');
  const { data: inscripcionesData, loading: loadingInscripciones, error: errorInscripciones } = useApiFetch<Inscripcion[]>('/inscripciones');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useApiFetch<Cursada[]>('/cursadas');
  const { data: bloquesData, loading: loadingBloques, error: errorBloques } = useApiFetch<BloqueHorario[]>('/bloques-horarios');
  const { data: aulasData, loading: loadingAulas, error: errorAulas } = useApiFetch<Aula[]>('/aulas');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');

  const curso = (cursosData ?? []).find(c => String(c.id) === id);
  const inscripciones = inscripcionesData ?? [];
  const cursadas = cursadasData ?? [];
  const bloques = bloquesData ?? [];
  const aulas = aulasData ?? [];
  const materias = materiasData ?? [];
  const hoy = hoyISO();

  // Fuente única: matrículas del ciclo actual con este curso, sin inactivos, Desertores ni
  // Egresados (ver useMatriculadosDeCurso).
  const { matriculados: matriculadosDelCurso, loading: loadingMatriculados, error: errorMatriculados } =
    useMatriculadosDeCurso(curso?.id ?? null);
  const matriculados = matriculadosDelCurso.map(m => m.estudiante);

  interface UbicacionActual {
    aula: string;
    materia: string;
    tipo: Inscripcion['tipo'];
  }

  // Dónde está el estudiante en este momento (aula + materia + tipo de inscripción), si el
  // bloque horario (día + franja) vigente de alguna de sus inscripciones regulares corresponde
  // a una cursada de OTRO curso: por ejemplo está recuperando, intensificando o cursando una
  // materia que lo tiene habilitado en este curso pero que ahora mismo se dicta en otro salón.
  // Si ahora no tiene clase, o la tiene en una cursada de este mismo curso, undefined: no hay
  // nada que aclararle al preceptor.
  const ubicacionActualDe = (dni: number): UbicacionActual | undefined => {
    if (!curso) return undefined;
    const dia = diaSemanaActual();
    if (!dia) return undefined;
    const hora = horaActual();
    const inscripcionesDelEstudiante = inscripciones.filter(i => i.estudianteDni === dni && i.estado === 'Regular');
    for (const insc of inscripcionesDelEstudiante) {
      const cursada = cursadas.find(c => c.id === insc.cursadaId);
      if (!cursada || cursada.cursoId === curso.id) continue;
      const bloqueActual = bloques.find(b => b.cursadaId === insc.cursadaId && b.dia === dia && b.horaIni <= hora && hora < b.horaFin);
      if (!bloqueActual) continue;
      const aula = aulas.find(a => a.id === cursada.aulaId);
      const materia = materias.find(m => m.id === cursada.materiaId);
      if (aula && materia) return { aula: aula.nombre, materia: materia.nombre, tipo: insc.tipo };
    }
    return undefined;
  };

  // La lista institucional se puede pasar más de una vez por día porque un curso tiene horario
  // curricular y horario extracurricular. En la primera apertura del día están habilitados
  // todos los matriculados; de ahí en más solo quedan habilitados quienes, en el horario de
  // esta apertura, tengan una inscripción Regular a alguna cursada extracurricular en curso
  // (de este curso o de otro): son quienes corresponde volver a marcar en esta segunda vuelta.
  const estaCursandoExtracurricularAhora = (dni: number): boolean => {
    const dia = diaSemanaActual();
    if (!dia) return false;
    const hora = horaActual();
    const inscripcionesDelEstudiante = inscripciones.filter(i => i.estudianteDni === dni && i.estado === 'Regular');
    return inscripcionesDelEstudiante.some(insc => {
      const cursada = cursadas.find(c => c.id === insc.cursadaId);
      if (!cursada || cursada.tipo !== 'Extracurricular') return false;
      return bloques.some(b => b.cursadaId === insc.cursadaId && b.dia === dia && b.horaIni <= hora && hora < b.horaFin);
    });
  };

  // A diferencia de estaCursandoExtracurricularAhora (que mira el instante actual, para
  // habilitar la segunda apertura), esto mira el día entero: si el estudiante tiene alguna
  // cursada extracurricular con bloque horario hoy, sus inasistencias del día se parten en dos
  // mitades (una por el horario curricular, otra por el extracurricular) en vez de contar entera.
  const tieneExtracurricularHoy = (dni: number): boolean => {
    const dia = diaSemanaActual();
    if (!dia) return false;
    const inscripcionesDelEstudiante = inscripciones.filter(i => i.estudianteDni === dni && i.estado === 'Regular');
    return inscripcionesDelEstudiante.some(insc => {
      const cursada = cursadas.find(c => c.id === insc.cursadaId);
      if (!cursada || cursada.tipo !== 'Extracurricular') return false;
      return bloques.some(b => b.cursadaId === insc.cursadaId && b.dia === dia);
    });
  };

  // Segunda apertura del día para un estudiante: ya hay un registro suyo de hoy Y ahora está en
  // una cursada extracurricular. Si ya hay registro pero ahora NO está en una, quien abre la
  // lista está corrigiendo la primera apertura.
  const esSegundaApertura = (dni: number, asistencias: AsistenciaInstitucional[]): boolean =>
    asistencias.some(a => a.estudianteDni === dni && a.fecha === hoy) && estaCursandoExtracurricularAhora(dni);

  // Presente por defecto para todos; si ya se pasó lista hoy para este estudiante, se respeta lo
  // cargado (permite retomar la lista sin perder lo ya marcado). Las marcas se arman recién
  // cuando TODO terminó de cargar (matriculados, inscripciones, cursadas, bloques y asistencias):
  // antes, los matriculados todavía no estaban y la lista quedaba vacía o a medias.
  const [presentes, setPresentes] = useState<Record<number, boolean>>({});
  const [sincronizado, setSincronizado] = useState(false);

  const cargando = loadingCursos || loadingMatriculados || loadingAsistencias
    || loadingInscripciones || loadingCursadas || loadingBloques || loadingAulas || loadingMaterias;
  const conError = errorCursos || errorMatriculados || errorAsistencias
    || errorInscripciones || errorCursadas || errorBloques || errorAulas || errorMaterias;

  if (!sincronizado && !cargando && !conError && curso && asistenciasData) {
    setSincronizado(true);
    const mapa: Record<number, boolean> = {};
    matriculados.forEach(est => {
      const registroHoy = asistenciasData.find(a => a.estudianteDni === est.dni && a.fecha === hoy);
      // Falta completa: ausente. Media falta: faltó a UNA apertura; si esta es la apertura
      // extracurricular (segunda) arranca presente, si es la curricular (primera) arranca ausente.
      const ausente = registroHoy !== undefined && (
        registroHoy.tipo === 'FaltaCompleta' ||
        (registroHoy.tipo === 'MediaFalta' && !esSegundaApertura(est.dni, asistenciasData))
      );
      mapa[est.id] = !ausente;
    });
    setPresentes(mapa);
  }

  const toggleAsistencia = (id: number) => {
    setPresentes(prev => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const cantidadAusentes = matriculados.filter(est => (presentes[est.id] ?? true) === false).length;

  // Ya se pasó lista hoy si al menos uno de los matriculados tiene un registro de hoy:
  // se puede seguir editando (guardar vuelve a reemplazar el registro de hoy de cada uno).
  const yaPasoListaHoy = matriculados.length > 0 && matriculados.some(est =>
    (asistenciasData ?? []).some(a => a.estudianteDni === est.dni && a.fecha === hoy)
  );

  // En la primera apertura del día está habilitado todo el mundo; de la segunda en más,
  // solo quienes ahora mismo estén cursando una materia extracurricular.
  // Todos quedan habilitados siempre: así "Editar lista de hoy" también permite corregir la
  // primera apertura (ver `esSegundaApertura` para cómo se combinan las dos).
  const estaAccesible = (): boolean => true;

  const matriculadosAccesibles = matriculados.filter(() => estaAccesible());

  // Registro de asistencia de hoy ya guardado (de una apertura anterior), para mostrarlo
  // en los inaccesibles en vez de inferirlo del checkbox de esta apertura.
  const registroDeHoy = (dni: number): AsistenciaInstitucional | undefined =>
    (asistenciasData ?? []).find(a => a.estudianteDni === dni && a.fecha === hoy);

  // Combina la falta de la otra apertura del día (la curricular, si esta es la extracurricular
  // o viceversa) con la de esta apertura para decidir el tipo final del día: falta en una sola
  // cuenta media falta; falta en las dos completa la falta entera; si no falta en ninguna, o el
  // estudiante no tiene materias extracurriculares hoy (una sola apertura define todo el día),
  // el resultado es directo.
  const tipoParaHoy = (est: Estudiante, registroExistente: AsistenciaInstitucional | undefined): TipoAsistencia => {
    const faltoEstaApertura = !(presentes[est.id] ?? true);

    if (!tieneExtracurricularHoy(est.dni)) {
      return faltoEstaApertura ? 'FaltaCompleta' : 'AsistenciaCompleta';
    }

    // La "otra apertura" solo existe si esta es la segunda: si no, el registro existente es el de
    // la propia primera apertura y se está corrigiendo, no hay que combinarlo con nada.
    const faltoLaOtraApertura = registroExistente && esSegundaApertura(est.dni, asistenciasData ?? [])
      ? registroExistente.tipo !== 'AsistenciaCompleta'
      : false;

    if (faltoEstaApertura && faltoLaOtraApertura) return 'FaltaCompleta';
    if (faltoEstaApertura || faltoLaOtraApertura) return 'MediaFalta';
    return 'AsistenciaCompleta';
  };

  // ── Guardar ───────────────────────────────────────────────────────────────

  const guardarAsistencia = async () => {
    // Solo se guarda el registro de hoy de los matriculados accesibles en esta apertura: los
    // inaccesibles ya tienen su asistencia de hoy tomada en otra apertura y no se toca.
    const actuales = asistenciasData ?? [];
    const guardados: AsistenciaInstitucional[] = [];

    try {
      for (const est of matriculadosAccesibles) {
        const registroExistente = actuales.find(a => a.estudianteDni === est.dni && a.fecha === hoy);
        const body = {
          estudianteDni: est.dni,
          fecha: hoy,
          tipo: tipoParaHoy(est, registroExistente),
          justificada: registroExistente?.justificada ?? false,
        };
        const guardado = registroExistente
          ? await apiFetch<AsistenciaInstitucional>(`/asistencias-institucionales/${registroExistente.id}`, {
              method: 'PUT',
              body: JSON.stringify(body),
            })
          : await apiFetch<AsistenciaInstitucional>('/asistencias-institucionales', {
              method: 'POST',
              body: JSON.stringify(body),
            });
        // El PUT/POST no devuelven el `estudiante` anidado (solo lo trae el listado/detalle real).
        guardados.push({ ...guardado, estudiante: est });
      }

      mostrarToast(TOAST.ASISTENCIA_GUARDADA);
      navigate(-1);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar la asistencia.');
    } finally {
      // Si falló a mitad de camino, lo ya guardado queda reflejado en el estado para que un
      // reintento haga PUT sobre esas filas y no vuelva a intentar crearlas.
      if (guardados.length > 0) {
        const dnisGuardados = guardados.map(g => g.estudianteDni);
        setAsistencias(prev => [
          ...(prev ?? []).filter(a => !(a.fecha === hoy && dnisGuardados.includes(a.estudianteDni))),
          ...guardados,
        ]);
      }
    }
  };

  const { enCurso: guardando, ejecutar: handleGuardar } = useAccionUnica(guardarAsistencia);

  // ── Estados de carga ──────────────────────────────────────────────────────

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
          <span className="material-symbols-outlined text-[1.25rem] shrink-0">edit_calendar</span>
          Ya se pasó lista hoy en este curso. Ahora solo podés tomar asistencia a quienes estén cursando una materia extracurricular en este momento; el resto ya quedó registrado y aparece inaccesible. Para quien tenga materias extracurriculares hoy, faltar en una sola apertura cuenta media falta; faltar en las dos completa la falta.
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
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">DNI</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Aula actual</th>
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Presente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {matriculados.map(est => {
                  const presente = presentes[est.id] ?? true;
                  const ubicacion = ubicacionActualDe(est.dni);
                  const accesible = estaAccesible();
                  const tipoGuardado = accesible ? undefined : registroDeHoy(est.dni)?.tipo;
                  const esPresenteFinal = accesible ? presente : tipoGuardado === 'AsistenciaCompleta';
                  return (
                    <Fragment key={est.id}>
                      <tr
                        onClick={accesible ? () => toggleAsistencia(est.id) : undefined}
                        title={accesible ? undefined : 'Ya se le tomó asistencia hoy en este curso; no tiene una materia extracurricular en curso ahora mismo.'}
                        className={`transition-colors duration-150 ${
                          accesible ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                        } ${
                          esPresenteFinal
                            ? `bg-success-container/30 ${accesible ? 'hover:bg-surface-container-high' : ''}`
                            : 'bg-error-container'
                        }`}
                      >
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{est.apellido}, {est.nombre}</td>
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{est.dni}</td>
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{ubicacion?.aula ?? '—'}</td>
                        <td className="px-4 py-3">
                          <label onClick={(e) => e.stopPropagation()} className="switch-lg">
                            <input
                              type="checkbox"
                              role="switch"
                              aria-label={`Presente: ${est.apellido}, ${est.nombre}`}
                              checked={presente}
                              disabled={!accesible}
                              onChange={() => toggleAsistencia(est.id)}
                            />
                            <span className="switch-lg-track" />
                          </label>
                        </td>
                      </tr>
                      {ubicacion && (
                        <tr className="bg-surface-container">
                          <td colSpan={4} className="px-4 py-2">
                            <p className="flex items-center gap-xs font-body text-xs text-on-surface-variant">
                              <span className="material-symbols-outlined text-[1rem] shrink-0">info</span>
                              Actualmente en el salón {ubicacion.aula}, {ACCION_INSCRIPCION[ubicacion.tipo]} {ubicacion.materia}.
                            </p>
                          </td>
                        </tr>
                      )}
                      {!accesible && (
                        <tr className="bg-surface-container">
                          <td colSpan={4} className="px-4 py-2">
                            <p className="flex items-center gap-xs font-body text-xs text-on-surface-variant">
                              <span className="material-symbols-outlined text-[1rem] shrink-0">lock</span>
                              Inaccesible: ya se le tomó asistencia hoy ({tipoGuardado && tipoAsistenciaLabel(tipoGuardado)}) y no tiene una materia extracurricular en curso ahora mismo.
                            </p>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {matriculados.map(est => {
              const presente = presentes[est.id] ?? true;
              const ubicacion = ubicacionActualDe(est.dni);
              const accesible = estaAccesible();
              const tipoGuardado = accesible ? undefined : registroDeHoy(est.dni)?.tipo;
              const esPresenteFinal = accesible ? presente : tipoGuardado === 'AsistenciaCompleta';
              return (
                <div
                  key={est.id}
                  className={`rounded-xl border border-outline-variant shadow-sm overflow-hidden ${accesible ? '' : 'opacity-50'} ${
                    esPresenteFinal ? 'bg-success-container/30' : 'bg-error-container'
                  }`}
                >
                  <label className={`p-4 flex items-center justify-between gap-3 ${accesible ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                    <div>
                      <p className="font-body text-body-sm text-on-surface font-medium">{est.apellido}, {est.nombre}</p>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">DNI {est.dni} · Aula: {ubicacion?.aula ?? '—'}</p>
                    </div>
                    <span className="switch-lg">
                      <input
                        type="checkbox"
                        role="switch"
                        aria-label={`Presente: ${est.apellido}, ${est.nombre}`}
                        checked={presente}
                        disabled={!accesible}
                        onChange={() => toggleAsistencia(est.id)}
                      />
                      <span className="switch-lg-track" />
                    </span>
                  </label>
                  {ubicacion && (
                    <p className="flex items-center gap-xs px-4 py-2 border-t border-outline-variant bg-surface-container font-body text-xs text-on-surface-variant">
                      <span className="material-symbols-outlined text-[1rem] shrink-0">info</span>
                      Actualmente en el salón {ubicacion.aula}, {ACCION_INSCRIPCION[ubicacion.tipo]} {ubicacion.materia}.
                    </p>
                  )}
                  {!accesible && (
                    <p className="flex items-center gap-xs px-4 py-2 border-t border-outline-variant bg-surface-container font-body text-xs text-on-surface-variant">
                      <span className="material-symbols-outlined text-[1rem] shrink-0">lock</span>
                      Inaccesible: ya se le tomó asistencia hoy ({tipoGuardado && tipoAsistenciaLabel(tipoGuardado)}) y no tiene una materia extracurricular en curso ahora mismo.
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Guardar */}
          <button
            onClick={handleGuardar}
            disabled={matriculadosAccesibles.length === 0 || guardando}
            className="cursor-pointer self-end px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:opacity-50"
          >
            {yaPasoListaHoy ? 'Guardar Cambios' : 'Guardar Asistencia'}
          </button>
        </>
      )}

    </div>
  );
}

export default PasarListaCurso;
