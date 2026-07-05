import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useEstudianteModal } from '../hooks/useEstudianteModal';
import { useMatriculaModal } from '../hooks/useMatriculaModal';
import type { Estudiante } from '../types/Estudiante';
import type { ContactoEmergencia } from '../types/ContactoEmergencia';
import type { Domicilio } from '../types/Domicilio';
import type { Matricula } from '../types/Matricula';
import { nombreCurso, type Curso } from '../types/Curso';
import EstadoBadge from '../components/elements/EstadoBadge';
import SeccionInfo from '../components/elements/SeccionInfo';
import CampoDetalle from '../components/elements/CampoDetalle';
import EstudianteModal from '../components/modals/EstudianteModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import CertificadoModal, { type TipoCertificado } from '../components/modals/CertificadoModal';
import MatriculaModal from '../components/modals/MatriculaModal';
import EstadoCarga from '../components/elements/EstadoCarga';
import { useToast } from '../hooks/useToast';
import { TOAST } from '../constants/toastMessages';
import { formatFecha } from '../constants/fechas';

function DetalleEstudiante() {
  const { legajo } = useParams<{ legajo: string }>();
  const navigate = useNavigate();
  const { data, loading, error } = useFetch<Estudiante[]>('/data/estudiantes.json');
  const { data: contactosData, setData: setContactos, loading: loadingContactos, error: errorContactos } = useFetch<ContactoEmergencia[]>('/data/contactosEmergencia.json');
  const { data: domiciliosData, setData: setDomicilios, loading: loadingDomicilios, error: errorDomicilios } = useFetch<Domicilio[]>('/data/domicilios.json');
  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { setData: setMatriculas, loading: loadingMatriculas, error: errorMatriculas } = useFetch<Matricula[]>('/data/matriculas.json');

  const [estudiante, setEstudiante]           = useState<Estudiante | null>(null);
  const [legajoSincronizado, setLegajoSincronizado] = useState<string | undefined>(undefined);
  const [confirmEliminar, setConfirmEliminar] = useState(false);
  const [certificadoAbierto, setCertificadoAbierto] = useState<TipoCertificado | null>(null);

  const contactos  = contactosData  ?? [];
  const domicilios = domiciliosData ?? [];
  const cursos     = (cursosData ?? []).filter(c => c.activo);
  const cursoOpciones = cursos.map(c => ({ id: c.id, label: nombreCurso(c) }));

  const { mostrarToast } = useToast();

  const {
    modalAbierto, form, errores, erroresContactos,
    abrirModalEdicion, cerrarModal,
    handleChange, handleContactoChange,
    agregarContacto, eliminarContacto,
    validarForm,
  } = useEstudianteModal();

  const {
    modalAbierto: modalMatriculaAbierto,
    form: formMatricula,
    errores: erroresMatricula,
    abrirModal: abrirModalMatricula,
    cerrarModal: cerrarModalMatricula,
    handleChange: handleChangeMatricula,
    validarForm: validarFormMatricula,
  } = useMatriculaModal();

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

  // ── Matricular ────────────────────────────────────────────────────────────

  const handleGuardarMatricula = () => {
    if (!validarFormMatricula() || !estudiante) return;

    setMatriculas(prev => {
      const proximoId = (prev ?? []).length > 0 ? Math.max(...(prev ?? []).map(m => m.id)) + 1 : 1;
      return [
        ...(prev ?? []),
        { id: proximoId, legajoEstudiante: estudiante.legajo, cursoId: Number(formMatricula.cursoId), fecha: formMatricula.fecha },
      ];
    });

    cerrarModalMatricula();
    mostrarToast(TOAST.MATRICULA_CREADA);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando   = loading || loadingContactos || loadingDomicilios || loadingCursos || loadingMatriculas;
  const conError   = error   || errorContactos   || errorDomicilios   || errorCursos   || errorMatriculas;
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
          <div className="flex items-center gap-sm flex-wrap">
            <h1 className="font-headline text-headline-md font-bold text-on-surface">
              {estudiante.apellido}, {estudiante.nombre}
            </h1>
            <button
              onClick={abrirModalMatricula}
              className="cursor-pointer flex items-center gap-xs px-3 py-1.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shadow-sm shrink-0"
            >
              <span className="material-symbols-outlined text-[1.25rem]">how_to_reg</span>
              Matricular
            </button>
          </div>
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

      {/* Certificados y constancias */}
      <SeccionInfo icono="description" titulo="Certificados y Constancias">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setCertificadoAbierto('regular')}
            className="cursor-pointer flex items-center gap-xs px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            <span className="material-symbols-outlined text-[1.25rem]">verified</span>
            Generar certificado de alumno regular
          </button>
          <button
            onClick={() => setCertificadoAbierto('analitico')}
            className="cursor-pointer flex items-center gap-xs px-4 py-2.5 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[1.25rem]">pending_actions</span>
            Generar constancia de analítico en trámite
          </button>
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

      {/* Modal de matriculación */}
      {modalMatriculaAbierto && (
        <MatriculaModal
          form={formMatricula}
          errores={erroresMatricula}
          cursoOpciones={cursoOpciones}
          onClose={cerrarModalMatricula}
          onGuardar={handleGuardarMatricula}
          onChange={handleChangeMatricula}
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
