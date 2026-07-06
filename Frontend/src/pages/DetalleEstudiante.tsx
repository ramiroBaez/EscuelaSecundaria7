import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useEstudianteModal } from '../hooks/useEstudianteModal';
import type { Estudiante } from '../types/Estudiante';
import type { ContactoEmergencia } from '../types/ContactoEmergencia';
import type { Domicilio } from '../types/Domicilio';
import type { Inscripcion, EstadoInscripcion } from '../types/Inscripcion';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { Curso } from '../types/Curso';
import type { PeriodoCarga } from '../types/PeriodoCarga';
import type { CargaNumerica } from '../types/CargaNumerica';
import type { CargaConceptual } from '../types/CargaConceptual';
import { nombreCurso } from '../types/Curso';
import EstadoBadge from '../components/elements/EstadoBadge';
import SeccionInfo from '../components/elements/SeccionInfo';
import CampoDetalle from '../components/elements/CampoDetalle';
import EstudianteModal from '../components/modals/EstudianteModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import CertificadoModal, { type TipoCertificado } from '../components/modals/CertificadoModal';
import EstadoCarga from '../components/elements/EstadoCarga';
import { useToast } from '../hooks/useToast';
import { TOAST } from '../constants/toastMessages';
import { formatFecha } from '../constants/fechas';

const ESTADOS_INSCRIPCION: Array<EstadoInscripcion | 'Todos'> = [
  'Todos', 'Regular', 'Aprobada', 'Libre', 'Desaprobado', 'Discontinuo',
];

function DetalleEstudiante() {
  const { legajo } = useParams<{ legajo: string }>();
  const navigate = useNavigate();
  const { data, loading, error } = useFetch<Estudiante[]>('/data/estudiantes.json');
  const { data: contactosData, setData: setContactos, loading: loadingContactos, error: errorContactos } = useFetch<ContactoEmergencia[]>('/data/contactosEmergencia.json');
  const { data: domiciliosData, setData: setDomicilios, loading: loadingDomicilios, error: errorDomicilios } = useFetch<Domicilio[]>('/data/domicilios.json');
  const { data: inscripcionesData, loading: loadingInscripciones, error: errorInscripciones } = useFetch<Inscripcion[]>('/data/inscripciones.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: periodosCargaData, loading: loadingPeriodos, error: errorPeriodos } = useFetch<PeriodoCarga[]>('/data/periodosCarga.json');
  const { data: cargasNumericasData, loading: loadingCargasNum, error: errorCargasNum } = useFetch<CargaNumerica[]>('/data/cargasNumericas.json');
  const { data: cargasConceptualesData, loading: loadingCargasCon, error: errorCargasCon } = useFetch<CargaConceptual[]>('/data/cargasConceptuales.json');

  const [estudiante, setEstudiante]           = useState<Estudiante | null>(null);
  const [legajoSincronizado, setLegajoSincronizado] = useState<string | undefined>(undefined);
  const [confirmEliminar, setConfirmEliminar] = useState(false);
  const [certificadoAbierto, setCertificadoAbierto] = useState<TipoCertificado | null>(null);
  const [filtroEstado, setFiltroEstado]       = useState<EstadoInscripcion | 'Todos'>('Todos');

  const contactos  = contactosData  ?? [];
  const domicilios = domiciliosData ?? [];

  const { mostrarToast } = useToast();

  const {
    modalAbierto, form, errores, erroresContactos,
    abrirModalEdicion, cerrarModal,
    handleChange, handleContactoChange,
    agregarContacto, eliminarContacto,
    validarForm,
  } = useEstudianteModal();

  // Ajuste de estado durante el render (no en un efecto): sincroniza `estudiante`
  // con el registro fetcheado solo cuando cambia el legajo de la URL, ya que
  // luego `estudiante` se edita localmente (handleGuardar) de forma independiente.
  if (data && legajo !== legajoSincronizado) {
    setLegajoSincronizado(legajo);
    const found = data.find(est => String(est.legajo) === legajo);
    setEstudiante(found ?? null);
  }

  const contactosDelEstudiante = estudiante ? contactos.filter(c => c.legajoEstudiante === estudiante.legajo) : [];
  const domicilioDelEstudiante = estudiante ? domicilios.find(d => d.legajoEstudiante === estudiante.legajo) : undefined;

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = () => {
    if (!validarForm(data ?? []) || !estudiante) return;

    const legajoActual = estudiante.legajo;
    const nuevoLegajo   = Number(form.legajo);

    setEstudiante(prev =>
      prev
        ? {
            ...prev,
            apellido:        form.apellido,
            nombre:          form.nombre,
            dni:             Number(form.dni),
            cuil:            form.cuil,
            email:           form.email,
            telefono:        form.telefono,
            fechaNacimiento: form.fechaNacimiento,
            folio:           Number(form.folio),
            legajo:          nuevoLegajo,
            libro:           Number(form.libro),
            nacionalidad:    form.nacionalidad,
          }
        : prev
    );

    setContactos(prev => {
      const restantes = (prev ?? []).filter(c => c.legajoEstudiante !== legajoActual);
      const proximoId = restantes.length > 0 ? Math.max(...restantes.map(c => c.id)) + 1 : 1;
      return [
        ...restantes,
        ...form.contactos.map((c, idx) => ({ id: proximoId + idx, legajoEstudiante: nuevoLegajo, activo: true, ...c, dni: Number(c.dni) })),
      ];
    });

    setDomicilios(prev =>
      (prev ?? []).map(d => d.legajoEstudiante === legajoActual ? { ...d, legajoEstudiante: nuevoLegajo } : d)
    );

    cerrarModal();
    mostrarToast(TOAST.ESTUDIANTE_MODIFICADO);
  };

  // ── Inscripciones enriquecidas ────────────────────────────────────────────

  const inscripcionesEnriquecidas = useMemo(() => {
    if (!estudiante) return [];
    const periodos  = periodosCargaData     ?? [];
    const cargasNum = cargasNumericasData   ?? [];
    const cargasCon = cargasConceptualesData ?? [];
    const cursadas  = cursadasData  ?? [];
    const materias  = materiasData  ?? [];
    const cursos    = cursosData    ?? [];

    return (inscripcionesData ?? [])
      .filter(i => i.legajoEstudiante === estudiante.legajo)
      .map(inscripcion => {
        const cursada = cursadas.find(c => c.id === inscripcion.cursadaId);
        const materia = cursada ? materias.find(m => m.id === cursada.materiaId) : undefined;
        const curso   = cursada ? cursos.find(c => c.id === cursada.cursoId)    : undefined;

        let porcentajeAsistencia: number | null = null;
        if (cursada && cursada.cantidadClases > 0) {
          const hoy = new Date().toISOString().slice(0, 10);
          const periodosDelCiclo = periodos.filter(
            p => p.cicloLectivoId === cursada.cicloLectivoId && p.fechaIni <= hoy
          );
          const ultimoPeriodo = periodosDelCiclo.length > 0
            ? periodosDelCiclo.reduce((max, p) => p.fechaFin > max.fechaFin ? p : max)
            : null;
          if (ultimoPeriodo) {
            const cargaNum = cargasNum.find(c => c.inscripcionId === inscripcion.id && c.periodoCargaId === ultimoPeriodo.id);
            const cargaCon = cargasCon.find(c => c.inscripcionId === inscripcion.id && c.periodoCargaId === ultimoPeriodo.id);
            const inasistencias = cargaNum?.inasistencias ?? cargaCon?.inasistencias ?? null;
            if (inasistencias !== null) {
              porcentajeAsistencia = Math.round((inasistencias / cursada.cantidadClases) * 100);
            }
          }
        }

        return { inscripcion, cursada, materia, curso, porcentajeAsistencia };
      });
  }, [inscripcionesData, cursadasData, materiasData, cursosData, periodosCargaData, cargasNumericasData, cargasConceptualesData, estudiante]);

  const inscripcionesFiltradas = filtroEstado === 'Todos'
    ? inscripcionesEnriquecidas
    : inscripcionesEnriquecidas.filter(item => item.inscripcion.estado === filtroEstado);

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loading || loadingContactos || loadingDomicilios ||
                   loadingInscripciones || loadingCursadas || loadingMaterias ||
                   loadingCursos || loadingPeriodos || loadingCargasNum || loadingCargasCon;
  const conError = error || errorContactos || errorDomicilios ||
                   errorInscripciones || errorCursadas || errorMaterias ||
                   errorCursos || errorPeriodos || errorCargasNum || errorCargasCon;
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
            No existe un estudiante con el legajo {legajo}.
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
            <button
              onClick={() => abrirModalEdicion(estudiante, contactosDelEstudiante)}
              className="cursor-pointer flex items-center gap-xs px-4 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[1.25rem]">edit</span>
              Editar
            </button>
            <button
              onClick={() => setConfirmEliminar(true)}
              className="cursor-pointer flex items-center gap-xs px-4 py-2 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-error-container hover:text-error hover:border-error transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[1.25rem]">delete</span>
              Eliminar
            </button>
          </div>
        </div>

        {/* Nombre y subtítulo */}
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            {estudiante.apellido}, {estudiante.nombre}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Legajo #{estudiante.legajo} · Ficha completa del estudiante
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
          <CampoDetalle label="Edad"                value={`${estudiante.edad} años`} />
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">Estado</span>
            <EstadoBadge estado={estudiante.estado} />
          </div>
        </div>
      </SeccionInfo>

      {/* Datos de legajo y domicilio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <SeccionInfo icono="folder_open" titulo="Datos del legajo">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <CampoDetalle label="Folio"  value={estudiante.folio} />
            <CampoDetalle label="Legajo" value={estudiante.legajo} />
            <CampoDetalle label="Libro"  value={estudiante.libro} />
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

      {/* Inscripciones */}
      <SeccionInfo
        icono="school"
        titulo={`Inscripciones (${inscripcionesEnriquecidas.length})`}
        accionesHeader={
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
        }
      >
        {inscripcionesFiltradas.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            {filtroEstado === 'Todos'
              ? 'Sin inscripciones registradas.'
              : `Sin inscripciones con estado "${filtroEstado}".`}
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant">
            {inscripcionesFiltradas.map(({ inscripcion, cursada, materia, curso, porcentajeAsistencia }) => (
              <div
                key={inscripcion.id}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 py-4 first:pt-0 last:pb-0 items-start"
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
              </div>
            ))}
          </div>
        )}
      </SeccionInfo>

      {/* Certificados y constancias */}
      <div className="flex flex-col gap-3 border-t border-outline-variant pt-6">
        <h2 className="font-label text-label-md font-bold text-on-surface flex items-center gap-sm">
          <span className="material-symbols-outlined text-primary text-[1.25rem]">description</span>
          Certificados y Constancias
        </h2>
        <div className="flex flex-wrap gap-3">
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

      {/* Modal de edición */}
      {modalAbierto && (
        <EstudianteModal
          modoEdicion={true}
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
          onConfirmar={() => {
            setEstudiante(prev => prev ? { ...prev, activo: false } : prev);
            mostrarToast(TOAST.ESTUDIANTE_ELIMINADO);
            setConfirmEliminar(false);
            navigate(-1);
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

    </div>
  );
}

export default DetalleEstudiante;
