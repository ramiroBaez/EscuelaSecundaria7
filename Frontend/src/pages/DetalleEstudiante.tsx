import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useEstudianteModal } from '../hooks/useEstudianteModal';
import { useAuth } from '../hooks/useAuth';
import { PERMISOS } from '../constants/permisos';
import { apiFetch, ApiError } from '../services/api';
import type { Estudiante, EstudianteDetalle } from '../types/Estudiante';
import { evaluarElegibilidadCursada, porcentajeAsistenciaInscripcion, promedioCargaHorariaCiclo, TOPE_INTENSIFICACIONES_SIMULTANEAS, type Inscripcion, type EstadoInscripcion, type TipoInscripcion } from '../types/Inscripcion';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { CargaNumerica } from '../types/CargaNumerica';
import type { CargaValorativa } from '../types/CargaValorativa';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { Matricula } from '../types/Matricula';
import type { Aula } from '../types/Aula';
import { nombreCurso, type Curso } from '../types/Curso';
import { cicloLectivoActual, nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import EstadoBadge from '../components/elements/EstadoBadge';
import AccionesInscripcion from '../components/elements/AccionesInscripcion';
import SeccionInfo from '../components/elements/SeccionInfo';
import CampoDetalle from '../components/elements/CampoDetalle';
import EstudianteModal from '../components/modals/EstudianteModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import CertificadoModal, { type TipoCertificado } from '../components/modals/CertificadoModal';
import BoletinModal from '../components/modals/BoletinModal';
import SeleccionCursadaInscripcionModal, { type CursadaSugerida } from '../components/modals/SeleccionCursadaInscripcionModal';
import type { CursadaOpcion } from '../types/Cursada';
import EstadoCarga from '../components/elements/EstadoCarga';
import { useToast } from '../hooks/useToast';
import { TOAST } from '../constants/toastMessages';
import { calcularEdad, formatFecha, hoyISO } from '../constants/fechas';

const ESTADOS_INSCRIPCION: Array<EstadoInscripcion | 'Todos'> = [
  'Todos', 'Regular', 'Aprobada', 'Libre', 'Desaprobado', 'Discontinuo',
];

function DetalleEstudiante() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { tienePermiso } = useAuth();
  const { data, loading, error } = useApiFetch<Estudiante[]>('/estudiantes');
  const { data: inscripcionesData, setData: setInscripciones, loading: loadingInscripciones, error: errorInscripciones } = useApiFetch<Inscripcion[]>('/inscripciones');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useApiFetch<Cursada[]>('/cursadas');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');
  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useApiFetch<Curso[]>('/cursos');
  const { data: cargasNumericasData, loading: loadingCargasNum, error: errorCargasNum } = useApiFetch<CargaNumerica[]>(tienePermiso(PERMISOS.CARGAS_NUMERICAS.ver) ? '/cargas-numericas' : null);
  const { data: cargasValorativasData, loading: loadingCargasVal, error: errorCargasVal } = useApiFetch<CargaValorativa[]>(tienePermiso(PERMISOS.CARGAS_VALORATIVAS.ver) ? '/cargas-valorativas' : null);
  const { data: bloquesData, loading: loadingBloques, error: errorBloques } = useApiFetch<BloqueHorario[]>('/bloques-horarios');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');
  const { data: matriculasData, setData: setMatriculas, loading: loadingMatriculas, error: errorMatriculas } = useApiFetch<Matricula[]>('/matriculas');
  const { data: aulasData, loading: loadingAulas, error: errorAulas } = useApiFetch<Aula[]>('/aulas');

  const [estudiante, setEstudiante]           = useState<Estudiante | null>(null);
  const [idSincronizado, setIdSincronizado] = useState<string | undefined>(undefined);
  const [confirmEliminar, setConfirmEliminar] = useState(false);
  const [certificadoAbierto, setCertificadoAbierto] = useState<TipoCertificado | null>(null);
  const [boletinAbierto, setBoletinAbierto] = useState(false);
  const [filtroEstado, setFiltroEstado]       = useState<EstadoInscripcion | 'Todos'>('Todos');
  const [seleccionCursadaAbierta, setSeleccionCursadaAbierta] = useState(false);

  const cicloActual = cicloLectivoActual(ciclosData ?? []);

  const { mostrarToast, mostrarError } = useToast();

  const {
    modalAbierto, form, errores, erroresContactos,
    abrirModalEdicion, cerrarModal,
    handleChange, handleContactoChange,
    agregarContacto, eliminarContacto,
    validarForm,
  } = useEstudianteModal();

  // Ajuste de estado durante el render (no en un efecto): sincroniza `estudiante`
  // con el registro fetcheado solo cuando cambia el id de la URL, ya que
  // luego `estudiante` se edita localmente (handleGuardar) de forma independiente.
  if (data && id !== idSincronizado) {
    setIdSincronizado(id);
    const found = data.find(est => String(est.id) === id);
    setEstudiante(found ?? null);
  }

  const contactosDelEstudiante = estudiante ? estudiante.contactosEmergencia.filter(c => c.activo) : [];
  const domicilioDelEstudiante = estudiante?.domicilio;

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = async () => {
    if (!validarForm(data ?? []) || !estudiante) return;

    const datosPrincipales = {
      apellido: form.apellido,
      nombre: form.nombre,
      dni: Number(form.dni),
      cuil: form.cuil,
      email: form.email,
      telefono: form.telefono,
      fechaNacimiento: form.fechaNacimiento,
      folio: Number(form.folio),
      libro: Number(form.libro),
      nacionalidad: form.nacionalidad,
      // Si ya existe un domicilio con la misma calle y número (p. ej. un hermano), el backend lo reutiliza.
      domicilio: { calle: form.calle, numero: Number(form.numero) },
      // Reemplazan a los contactos activos (al menos uno, lo exige el dominio).
      contactosEmergencia: form.contactos.map(c => ({
        nombre: c.nombre,
        apellido: c.apellido,
        dni: Number(c.dni),
        cuil: c.cuil,
        email: c.email,
        telefono: c.telefono,
      })),
    };

    try {
      const actualizado = await apiFetch<EstudianteDetalle>(`/estudiantes/${estudiante.id}`, {
        method: 'PUT',
        body: JSON.stringify(datosPrincipales),
      });
      setEstudiante(actualizado);

      cerrarModal();
      mostrarToast(TOAST.ESTUDIANTE_MODIFICADO);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar el estudiante.');
    }
  };

  // ── Inscripciones enriquecidas ────────────────────────────────────────────

  // Historial completo: incluye inscripciones de cualquier ciclo lectivo, no solo el vigente
  // (cada una lleva su propio ciclo, derivado de la cursada, para poder distinguirlas). Se
  // ordenan del ciclo lectivo más reciente al más antiguo, y dentro de cada uno por fecha.
  const inscripcionesEnriquecidas = useMemo(() => {
    if (!estudiante) return [];
    const cargasNum = cargasNumericasData   ?? [];
    const cargasVal = cargasValorativasData ?? [];
    const cursadas  = cursadasData  ?? [];
    const materias  = materiasData  ?? [];
    const cursos    = cursosData    ?? [];
    const ciclos    = ciclosData    ?? [];

    return (inscripcionesData ?? [])
      .filter(i => i.estudianteDni === estudiante.dni)
      .map(inscripcion => {
        const cursada = cursadas.find(c => c.id === inscripcion.cursadaId);
        const materia = cursada ? materias.find(m => m.id === cursada.materiaId) : undefined;
        const curso   = cursada ? cursos.find(c => c.id === cursada.cursoId)    : undefined;
        const ciclo   = cursada ? ciclos.find(c => c.id === cursada.cicloLectivoId) : undefined;

        // Mismo cálculo que en el resto de las pantallas: suma de las inasistencias de todos los períodos.
        const porcentajeAsistencia = cursada
          ? porcentajeAsistenciaInscripcion(
              cursada.cantidadClases,
              cargasNum.filter(c => c.inscripcionId === inscripcion.id),
              cargasVal.filter(c => c.inscripcionId === inscripcion.id),
            )
          : null;

        return { inscripcion, cursada, materia, curso, ciclo, porcentajeAsistencia };
      })
      .sort((a, b) => {
        const cicloDiff = (b.ciclo?.fechaIni ?? '').localeCompare(a.ciclo?.fechaIni ?? '');
        return cicloDiff !== 0 ? cicloDiff : b.inscripcion.fecha.localeCompare(a.inscripcion.fecha);
      });
  }, [inscripcionesData, cursadasData, materiasData, cursosData, cargasNumericasData, cargasValorativasData, ciclosData, estudiante]);

  // Inscripciones vigentes (del ciclo lectivo actual) vs. historial (de ciclos anteriores):
  // se muestran en dos secciones separadas para no mezclar lo activo con lo histórico.
  const inscripcionesActuales = cicloActual
    ? inscripcionesEnriquecidas.filter(item => item.ciclo?.id === cicloActual.id)
    : [];
  const inscripcionesHistoricas = cicloActual
    ? inscripcionesEnriquecidas.filter(item => item.ciclo?.id !== cicloActual.id)
    : inscripcionesEnriquecidas;

  const inscripcionesFiltradas = filtroEstado === 'Todos'
    ? inscripcionesActuales
    : inscripcionesActuales.filter(item => item.inscripcion.estado === filtroEstado);

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loading ||
                   loadingInscripciones || loadingCursadas || loadingMaterias ||
                   loadingCursos || loadingCargasNum || loadingCargasVal ||
                   loadingBloques || loadingCiclos || loadingMatriculas || loadingAulas;
  const conError = error ||
                   errorInscripciones || errorCursadas || errorMaterias ||
                   errorCursos || errorCargasNum || errorCargasVal ||
                   errorBloques || errorCiclos || errorMatriculas || errorAulas;
  if (cargando || conError) return <EstadoCarga loading={cargando} error={conError} />;

  if (!estudiante) {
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
            No existe un estudiante con el id {id}.
          </p>
        </div>
      </div>
    );
  }

  // ── Inscribir a una cursada (misma elegibilidad que GestionInscripcionesCursada,
  // pero con el estudiante fijo y la cursada como variable) ──────────────────

  const bloques = bloquesData ?? [];
  const cursadasTodas = cursadasData ?? [];
  const cursos = cursosData ?? [];
  const aulas = aulasData ?? [];

  // Solo cursadas del ciclo lectivo vigente: no tiene sentido inscribirse a una histórica.
  const cursadasDelCicloActual = cicloActual ? cursadasTodas.filter(c => c.cicloLectivoId === cicloActual.id) : [];
  const promedioCargaHoraria = promedioCargaHorariaCiclo(cursadasDelCicloActual, bloques);

  const evaluacionesCursadas = cicloActual
    ? cursadasDelCicloActual.map(cursada => ({
        cursada,
        elegibilidad: evaluarElegibilidadCursada({
          estudianteDni: estudiante.dni,
          cursada,
          inscripciones: inscripcionesData ?? [],
          cursadas: cursadasTodas,
          bloques,
          aulas,
          cursos,
          cicloLectivoId: cicloActual.id,
          promedioCargaHoraria,
        }),
      }))
    : [];

  // El cupo de intensificación es una propiedad del estudiante, no de la cursada: es el mismo
  // para todas las filas de evaluacionesCursadas, así que alcanza con tomarlo de la primera.
  const intensificacionesRestantes = evaluacionesCursadas[0]?.elegibilidad.intensificacionesRestantes ?? TOPE_INTENSIFICACIONES_SIMULTANEAS;

  const cursadasSugeridas: { cursada: CursadaSugerida; motivo?: string; soloOyente?: string }[] = evaluacionesCursadas.map(({ cursada, elegibilidad }) => {
    const materia = (materiasData ?? []).find(m => m.id === cursada.materiaId);
    const curso = cursos.find(c => c.id === cursada.cursoId);
    return {
      cursada: {
        id: cursada.id,
        materiaNombre: materia?.nombre ?? '—',
        cursoNombre: curso ? nombreCurso(curso) : '—',
        tipo: cursada.tipo,
        cupoAulaRestante: elegibilidad.cupoAulaRestante,
        cargaHorariaAlta: elegibilidad.cargaHorariaAlta,
        turnoDistinto: elegibilidad.turnoDistinto,
      },
      motivo: elegibilidad.motivo,
      soloOyente: elegibilidad.soloOyente,
    };
  });

  // Cursadas donde se podría intensificar la materia de `cursadaId` (misma materia, mismo
  // ciclo lectivo, en cualquier curso): puede ser distinta de la cursada de la inscripción.
  const cursadaIntensificacionOpcionesDe = (cursadaId: number): CursadaOpcion[] => {
    const cursadaBase = cursadasTodas.find(c => c.id === cursadaId);
    if (!cursadaBase) return [];
    return cursadasTodas
      .filter(c => c.id !== cursadaBase.id && c.materiaId === cursadaBase.materiaId && c.cicloLectivoId === cursadaBase.cicloLectivoId)
      .map(c => {
        const materiaDeC = (materiasData ?? []).find(m => m.id === c.materiaId);
        const cursoDeC = cursos.find(cur => cur.id === c.cursoId);
        return { id: c.id, materiaNombre: materiaDeC?.nombre ?? '—', cursoNombre: cursoDeC ? nombreCurso(cursoDeC) : '—' };
      });
  };

  // La baja del estudiante pasa a Discontinuo sus inscripciones vigentes (Regular o Libre).
  const vigentesDelEstudiante = (inscripcionesData ?? []).filter(
    i => i.estudianteDni === estudiante.dni && (i.estado === 'Regular' || i.estado === 'Libre'),
  ).length;

  // Baja y reincorporación de una inscripción: el back valida y recalcula la matrícula.
  const actualizarInscripcion = (actualizada: Inscripcion) => {
    setInscripciones(prev => (prev ?? []).map(i => i.id === actualizada.id ? { ...i, ...actualizada } : i));
    apiFetch<Matricula[]>('/matriculas').then(setMatriculas).catch(() => {});
  };

  const handleInscribirCursada = async ({ cursadaId, tipo, cursadaIntensificacionId }: { cursadaId: number; tipo: TipoInscripcion; cursadaIntensificacionId?: number }) => {
    const hoy = hoyISO();
    const cursadaElegida = cursadasTodas.find(c => c.id === cursadaId)!;
    const cursadaIntensifElegida = cursadaIntensificacionId !== undefined
      ? cursadasTodas.find(c => c.id === cursadaIntensificacionId) ?? null
      : null;

    try {
      // El back exige que el estudiante esté matriculado en el ciclo para inscribirlo: si todavía
      // no lo está, se lo matricula en el curso de esta cursada (después se ajusta al curso más alto).
      const matriculasLocales = matriculasData ?? [];
      if (cicloActual && !matriculasLocales.some(m => m.estudianteDni === estudiante.dni && m.cicloLectivoId === cicloActual.id)) {
        const cursoDeLaCursada = cursos.find(c => c.id === cursadaElegida.cursoId);
        const matricula = await apiFetch<Matricula>('/matriculas', {
          method: 'POST',
          body: JSON.stringify({ estudianteDni: estudiante.dni, cursoId: cursadaElegida.cursoId, cicloLectivoId: cicloActual.id, fecha: hoy }),
        });
        if (cursoDeLaCursada) {
          const nueva = { ...matricula, estudiante, curso: cursoDeLaCursada, cicloLectivo: cicloActual };
          setMatriculas(prev => [...(prev ?? []), nueva]);
        }
      }

      const creada = await apiFetch<Inscripcion>('/inscripciones', {
        method: 'POST',
        body: JSON.stringify({
          estudianteDni: estudiante.dni,
          cursadaId,
          tipo,
          ...(cursadaIntensificacionId !== undefined ? { cursadaIntensificacionId } : {}),
          fecha: hoy,
        }),
      });
      const nuevaInscripcion: Inscripcion = {
        ...creada,
        estudiante,
        cursada: cursadaElegida,
        cursadaIntensificacion: cursadaIntensifElegida,
      };
      setInscripciones(prev => [...(prev ?? []), nuevaInscripcion]);

      // La matrícula (curso más alto entre las inscripciones, RN-14) la recalcula el back: se vuelve a pedir.
      apiFetch<Matricula[]>('/matriculas').then(setMatriculas).catch(() => {});

      setSeleccionCursadaAbierta(false);
      mostrarToast(TOAST.INSCRIPCION_CREADA);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo crear la inscripción.');
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div className="flex flex-col gap-3">

        {/* Fila superior: Volver (izq) | Editar + Eliminar (der) */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            onClick={() => navigate(-1)}
            className="cursor-pointer flex items-center gap-xs px-3 py-1.5 text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[1.25rem]">arrow_back</span>
            Volver
          </button>

          <div className="flex items-center gap-sm flex-wrap">
            {tienePermiso(PERMISOS.ESTUDIANTES.editar) && (
            <button
              onClick={() => abrirModalEdicion(estudiante, contactosDelEstudiante, domicilioDelEstudiante)}
              className="cursor-pointer flex items-center gap-xs px-4 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[1.25rem]">edit</span>
              Editar
            </button>
            )}
            {tienePermiso(PERMISOS.ESTUDIANTES.editar) && estudiante.activo !== false && (
            <button
              onClick={() => setConfirmEliminar(true)}
              className="cursor-pointer flex items-center gap-xs px-4 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-error-container hover:text-error hover:border-error transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[1.25rem]">delete</span>
              Dar de baja
            </button>
            )}
            {tienePermiso(PERMISOS.ESTUDIANTES.editar) && estudiante.activo === false && (
            <button
              onClick={async () => {
                try {
                  const reactivado = await apiFetch<Estudiante>(`/estudiantes/${estudiante.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ activo: true }),
                  });
                  setEstudiante(reactivado);
                  mostrarToast('Estudiante reactivado correctamente.');
                } catch (e) {
                  mostrarError(e instanceof ApiError ? e.message : 'No se pudo reactivar al estudiante.');
                }
              }}
              className="cursor-pointer flex items-center gap-xs px-4 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[1.25rem]">restart_alt</span>
              Reactivar
            </button>
            )}
          </div>
        </div>

        {/* Nombre y subtítulo */}
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            {estudiante.apellido}, {estudiante.nombre}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            DNI #{estudiante.dni} · Ficha completa del estudiante
          </p>
        </div>

      </div>

      {/* Datos personales */}
      <SeccionInfo icono="person" titulo="Datos personales">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <CampoDetalle label="Apellido"            value={estudiante.apellido} />
          <CampoDetalle label="Nombre"              value={estudiante.nombre} />
          <CampoDetalle label="DNI"                 value={estudiante.dni} />
          <CampoDetalle label="CUIL"                value={estudiante.cuil} />
          <CampoDetalle label="Email"               value={estudiante.email} />
          <CampoDetalle label="Teléfono"            value={estudiante.telefono} />
          <CampoDetalle label="Fecha de Nacimiento" value={formatFecha(estudiante.fechaNacimiento)} />
          <CampoDetalle label="Nacionalidad"        value={estudiante.nacionalidad} />
          <CampoDetalle label="Edad"                value={`${calcularEdad(estudiante.fechaNacimiento)} años`} />
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">Estado</span>
            <EstadoBadge estado={estudiante.estado} />
          </div>
        </div>
      </SeccionInfo>

      {/* Datos de legajo y domicilio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <SeccionInfo icono="folder_open" titulo="Datos administrativos">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <CampoDetalle label="Folio" value={estudiante.folio} />
            <CampoDetalle label="DNI"   value={estudiante.dni} />
            <CampoDetalle label="Libro" value={estudiante.libro} />
          </div>
        </SeccionInfo>

        {domicilioDelEstudiante && (
          <SeccionInfo icono="home" titulo="Domicilio">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <CampoDetalle label="Calle"  value={domicilioDelEstudiante.calle} />
              <CampoDetalle label="Número" value={domicilioDelEstudiante.numero} />
            </div>
          </SeccionInfo>
        )}
      </div>

      {/* Contactos de emergencia */}
      <SeccionInfo icono="emergency" titulo={`Contactos de emergencia (${contactosDelEstudiante.length})`}>
        <div className="flex flex-col divide-y divide-outline-variant">
          {contactosDelEstudiante.map((contacto, idx) => (
            <div
              key={contacto.id}
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ${idx > 0 ? 'pt-6' : ''} ${idx < contactosDelEstudiante.length - 1 ? 'pb-6' : ''}`}
            >
              {contactosDelEstudiante.length > 1 && (
                <div className="col-span-full">
                  <span className="font-label text-xs text-on-surface-variant uppercase tracking-wide">
                    Contacto {idx + 1}
                  </span>
                </div>
              )}
              <CampoDetalle label="Nombre"   value={contacto.nombre} />
              <CampoDetalle label="Apellido" value={contacto.apellido} />
              <CampoDetalle label="DNI"      value={contacto.dni} />
              <CampoDetalle label="CUIL"     value={contacto.cuil} />
              <CampoDetalle label="Email"    value={contacto.email} />
              <CampoDetalle label="Teléfono" value={contacto.telefono} />
            </div>
          ))}
        </div>
      </SeccionInfo>

      {/* Inscripciones vigentes: solo las del ciclo lectivo actual */}
      <SeccionInfo
        icono="school"
        titulo={`Inscripciones (${inscripcionesActuales.length})`}
        accionesHeader={
          <div className="flex items-center justify-between gap-sm flex-wrap">
            <div className="flex items-center gap-xs flex-wrap">
              {ESTADOS_INSCRIPCION.map(estado => (
                <button
                  key={estado}
                  type="button"
                  onClick={() => setFiltroEstado(estado)}
                  className={`cursor-pointer px-3 py-1 rounded-full font-label text-xs font-medium transition-colors duration-150 ${
                    filtroEstado === estado
                      ? 'bg-primary text-background'
                      : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                  }`}
                >
                  {estado}
                </button>
              ))}
            </div>
            {tienePermiso(PERMISOS.INSCRIPCIONES.crear) && (
              <button
                type="button"
                onClick={() => setSeleccionCursadaAbierta(true)}
                className="cursor-pointer flex items-center gap-xs px-3 py-1.5 bg-primary text-background font-label text-label-md rounded-lg hover:opacity-90 transition-all duration-200 shrink-0"
              >
                <span className="material-symbols-outlined text-[1.1rem]">person_add</span>
                Inscribir
              </button>
            )}
          </div>
        }
      >
        {inscripcionesFiltradas.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            {filtroEstado === 'Todos'
              ? cicloActual
                ? 'Sin inscripciones registradas en el ciclo lectivo actual.'
                : 'No hay un ciclo lectivo activo configurado.'
              : `Sin inscripciones con estado "${filtroEstado}".`}
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant">
            {inscripcionesFiltradas.map(({ inscripcion, cursada, materia, curso, porcentajeAsistencia }) => (
              <div
                key={inscripcion.id}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-4 py-4 first:pt-0 last:pb-0 items-start"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Cursada</span>
                  <span className="font-body text-body-sm text-on-surface font-medium">
                    {materia?.nombre ?? '—'}{curso ? ` · ${nombreCurso(curso)}` : ''}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Tipo de cursada</span>
                  <span className={`w-fit px-2.5 py-1 rounded-full font-label text-xs font-medium ${
                    cursada?.tipo === 'Extracurricular'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-surface-container-high text-on-surface'
                  }`}>
                    {cursada?.tipo ?? '—'}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Estado</span>
                  <EstadoBadge estado={inscripcion.estado} />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Asistencia</span>
                  <span className="font-body text-body-sm text-on-surface font-medium">
                    {porcentajeAsistencia !== null ? `${porcentajeAsistencia}%` : '—'}
                  </span>
                </div>
                <div className="flex items-center gap-xs lg:justify-end">
                  <AccionesInscripcion
                    inscripcion={inscripcion}
                    descripcion={`${estudiante.apellido}, ${estudiante.nombre}${materia ? ` (${materia.nombre})` : ''}`}
                    onCambioEstado={actualizarInscripcion}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </SeccionInfo>

      {/* Historial: inscripciones de ciclos lectivos anteriores al actual */}
      <SeccionInfo
        icono="history"
        titulo={`Historial de Inscripciones (${inscripcionesHistoricas.length})`}
      >
        {inscripcionesHistoricas.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            Sin inscripciones registradas en ciclos lectivos anteriores.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant">
            {inscripcionesHistoricas.map(({ inscripcion, cursada, materia, curso, ciclo, porcentajeAsistencia }) => (
              <div
                key={inscripcion.id}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-4 py-4 first:pt-0 last:pb-0 items-start"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Cursada</span>
                  <span className="font-body text-body-sm text-on-surface font-medium">
                    {materia?.nombre ?? '—'}{curso ? ` · ${nombreCurso(curso)}` : ''}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Ciclo lectivo</span>
                  <span className="font-body text-body-sm text-on-surface font-medium">
                    {ciclo ? nombreCicloLectivo(ciclo) : '—'}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Tipo de cursada</span>
                  <span className={`w-fit px-2.5 py-1 rounded-full font-label text-xs font-medium ${
                    cursada?.tipo === 'Extracurricular'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-surface-container-high text-on-surface'
                  }`}>
                    {cursada?.tipo ?? '—'}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Estado</span>
                  <EstadoBadge estado={inscripcion.estado} />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Asistencia</span>
                  <span className="font-body text-body-sm text-on-surface font-medium">
                    {porcentajeAsistencia !== null ? `${porcentajeAsistencia}%` : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </SeccionInfo>

      {/* Boletín, certificados y constancias (los emite el back en /reportes: exige REPORTES.ver) */}
      {tienePermiso(PERMISOS.REPORTES.ver) && (
      <div className="flex flex-col gap-3 border-t border-outline-variant pt-6">
        <h2 className="font-label text-label-md font-bold text-on-surface flex items-center gap-sm">
          <span className="material-symbols-outlined text-primary text-[1.25rem]">description</span>
          Boletín, Certificados y Constancias
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setBoletinAbierto(true)}
            className="cursor-pointer flex items-center gap-xs px-4 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[1.25rem]">assignment</span>
            Generar boletín
          </button>
          <button
            onClick={() => setCertificadoAbierto('regular')}
            className="cursor-pointer flex items-center gap-xs px-4 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[1.25rem]">verified</span>
            Generar certificado de alumno regular
          </button>
          <button
            onClick={() => setCertificadoAbierto('analitico')}
            className="cursor-pointer flex items-center gap-xs px-4 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[1.25rem]">pending_actions</span>
            Generar constancia de analítico en trámite
          </button>
        </div>
      </div>
      )}

      {/* Modal de edición */}
      {modalAbierto && (
        <EstudianteModal
          modoEdicion={true}
          estado={estudiante.estado}
          form={form}
          errores={errores}
          erroresContactos={erroresContactos}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
          onContactoChange={handleContactoChange}
          onAgregarContacto={agregarContacto}
          onEliminarContacto={eliminarContacto}
        />
      )}

      {/* Confirmación de eliminación (baja lógica) */}
      {confirmEliminar && (
        <ConfirmEliminar
          titulo="Dar de baja Estudiante"
          mensaje={`¿Estás seguro de que querés dar de baja a este estudiante? Dejará de aparecer en los listados, pero se conserva su historial.${
            vigentesDelEstudiante > 0
              ? ` Sus ${vigentesDelEstudiante} ${vigentesDelEstudiante === 1 ? 'inscripción vigente pasará' : 'inscripciones vigentes pasarán'} a Discontinuo.`
              : ''}`}
          textoConfirmar="Dar de baja"
          onConfirmar={async () => {
            try {
              await apiFetch<Estudiante>(`/estudiantes/${estudiante.id}`, { method: 'PATCH' });
              mostrarToast(TOAST.ESTUDIANTE_ELIMINADO);
              setConfirmEliminar(false);
              navigate('/trayectorias-estudiantiles/estudiantes', { replace: true });
            } catch (e) {
              mostrarError(e instanceof ApiError ? e.message : 'No se pudo eliminar al estudiante.');
              setConfirmEliminar(false);
            }
          }}
          onCancelar={() => setConfirmEliminar(false)}
        />
      )}

      {/* Certificado / constancia a imprimir */}
      {certificadoAbierto && (
        <CertificadoModal
          tipo={certificadoAbierto}
          estudiante={estudiante}
          onClose={() => setCertificadoAbierto(null)}
        />
      )}

      {/* Boletín a imprimir */}
      {boletinAbierto && (
        <BoletinModal
          estudiante={estudiante}
          onClose={() => setBoletinAbierto(false)}
        />
      )}

      {/* Inscribir a una cursada */}
      {seleccionCursadaAbierta && (
        <SeleccionCursadaInscripcionModal
          estudianteNombre={`${estudiante.apellido}, ${estudiante.nombre}`}
          cursadas={cursadasSugeridas}
          cursadaIntensificacionOpcionesDe={cursadaIntensificacionOpcionesDe}
          intensificacionesRestantes={intensificacionesRestantes}
          onClose={() => setSeleccionCursadaAbierta(false)}
          onInscribir={handleInscribirCursada}
        />
      )}

    </div>
  );
}

export default DetalleEstudiante;
