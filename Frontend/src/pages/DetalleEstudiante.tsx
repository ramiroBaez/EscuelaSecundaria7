import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import type { Estudiante } from '../types/Estudiante';
import { estudianteSchema, contactoEmergenciaSchema } from '../types/schemas/estudianteSchema';
import type {
  FormEstudiante,
  ErroresPrincipales,
  ErroresContacto, 
  ContactoForm,
} from '../types/estudianteFormTypes';
import { contactoVacio, formVacio } from '../types/estudianteFormTypes';
import EstadoBadge from '../components/EstadoBadge';
import SeccionInfo from '../components/SeccionInfo';
import CampoDetalle from '../components/CampoDetalle';
import EstudianteModal from '../components/EstudianteModal';
import ConfirmEliminar from '../components/ConfirmEliminar';

function DetalleEstudiante() {
    const { legajo } = useParams<{ legajo: string }>();
    const navigate = useNavigate();
    const { data, loading, error } = useFetch<Estudiante[]>('/data/estudiantes.json');

    const [estudiante, setEstudiante] = useState<Estudiante | null>(null);

    // Modal edición
    const [modalAbierto, setModalAbierto]         = useState(false);
    const [form, setForm]                         = useState<FormEstudiante>(formVacio);
    const [errores, setErrores]                   = useState<ErroresPrincipales>({});
    const [erroresContactos, setErroresContactos] = useState<ErroresContacto[]>([{}]);

    // Confirmar eliminación
    const [confirmEliminar, setConfirmEliminar] = useState(false);

    useEffect(() => {
        if (data) {
            const found = data.find(est => String(est.legajo) === legajo); 
            setEstudiante(found ?? null);
        }
    }, [data, legajo]); //data OR legajo

    // ── Handlers modal edición ────────────────────────────────────────────────

    const abrirModal = (est: Estudiante) => {
      const contactos = est.contacto_emergencia.length > 0
        ? est.contacto_emergencia.map(c => ({ ...c }))
        : [{ ...contactoVacio }];
      setForm({
        apellido:         est.apellido,
        nombre:           est.nombre,
        cuil:             est.cuil,
        fecha_nacimiento: est.fecha_nacimiento,
        folio:            String(est.folio),
        legajo:           String(est.legajo),
        libro:            String(est.libro),
        nacionalidad:     est.nacionalidad,
        contactos,
      });
      setErrores({});
      setErroresContactos(contactos.map(() => ({})));
      setModalAbierto(true);
    };

    const cerrarModal = () => {
      setModalAbierto(false);
      setErrores({});
      setErroresContactos([{}]);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setForm(prev => ({ ...prev, [name]: value }));  
        // "...prev" despliega el formulario en ese momento. ,"[name]: value" modifica el campo "name" con "value"
      if (errores[name as keyof ErroresPrincipales]) { //"as keyof" para decile a ts que name es de ese tipo de dato
        setErrores(prev => ({ ...prev, [name]: undefined }));
      }
    };

    const handleContactoChange = (idx: number, campo: keyof ContactoForm, valor: string) => {
      setForm(prev => {
        const contactos = [...prev.contactos];
        contactos[idx] = { ...contactos[idx], [campo]: valor };
        return { ...prev, contactos };
      });
      setErroresContactos(prev => {
        const next = [...prev];
        next[idx] = { ...next[idx], [campo]: undefined };
        return next;
      });
    };

    const agregarContacto = () => {
      setForm(prev => ({ ...prev, contactos: [...prev.contactos, { ...contactoVacio }] }));
      setErroresContactos(prev => [...prev, {}]);
    };

    const eliminarContacto = (idx: number) => {
      setForm(prev => ({ ...prev, contactos: prev.contactos.filter((_, i) => i !== idx) }));
      setErroresContactos(prev => prev.filter((_, i) => i !== idx));
    };

    const handleGuardar = () => {
      const { contactos, ...camposPrincipales } = form;
      const resultadoPrincipal = estudianteSchema.safeParse(camposPrincipales);

      const nuevosErroresContactos: ErroresContacto[] = contactos.map(c => {
        const res = contactoEmergenciaSchema.safeParse(c);
        if (res.success) return {};
        const errs: ErroresContacto = {};
        res.error.issues.forEach(issue => {
          const f = String(issue.path[0]) as keyof ContactoForm; 
          if (!errs[f]) errs[f] = issue.message;
        });
        return errs;
      });

      const hayErroresContactos = nuevosErroresContactos.some(e => Object.keys(e).length > 0);

      if (!resultadoPrincipal.success || hayErroresContactos) {
        if (!resultadoPrincipal.success) {
          const errs: ErroresPrincipales = {};
          resultadoPrincipal.error.issues.forEach(issue => {
            const f = String(issue.path[0]) as keyof ErroresPrincipales;
            if (!errs[f]) errs[f] = issue.message;
          });
          setErrores(errs);
        }
        setErroresContactos(nuevosErroresContactos);
        return;
      }

      setEstudiante(prev => prev
        ? {
            ...prev,
            apellido:            form.apellido,
            nombre:              form.nombre,
            cuil:                form.cuil,
            fecha_nacimiento:    form.fecha_nacimiento,
            folio:               Number(form.folio),
            legajo:              Number(form.legajo),
            libro:               Number(form.libro),
            nacionalidad:        form.nacionalidad,
            contacto_emergencia: form.contactos,
          }
        : prev
      );
      cerrarModal();
    };

    // ── Estados de carga ──────────────────────────────────────────────────────

    if (loading) {
      return (
        <div className="flex justify-center items-center h-40">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-outline-variant border-t-primary" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-xl border border-outline-variant bg-error-container p-4 text-error font-body text-body-sm">
          Error al cargar los datos: {error}
        </div>
      );
    }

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

    return (
      <div className="flex flex-col gap-8">

        {/* Encabezado */}
        <div className="flex flex-col gap-3">

          {/* Fila superior: Volver (izq) | Editar + Eliminar (der) */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="cursor-pointer flex items-center gap-xs px-3 py-1.5 text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[1.25rem]">arrow_back</span>
              Volver
            </button>

            <div className="flex items-center gap-sm">
              <button
                onClick={() => abrirModal(estudiante)}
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
            <CampoDetalle label="CUIL"                value={estudiante.cuil} />
            <CampoDetalle label="Fecha de Nacimiento" value={estudiante.fecha_nacimiento} />
            <CampoDetalle label="Nacionalidad"        value={estudiante.nacionalidad} />
            <CampoDetalle label="Edad"                value={`${estudiante.edad} años`} />
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface-variant">Estado</span>
              <EstadoBadge estado={estudiante.estado_estudiante} />
            </div>
          </div>
        </SeccionInfo>

        {/* Datos de legajo */}
        <SeccionInfo icono="folder_open" titulo="Datos del legajo">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <CampoDetalle label="Folio"  value={estudiante.folio} />
            <CampoDetalle label="Legajo" value={estudiante.legajo} />
            <CampoDetalle label="Libro"  value={estudiante.libro} />
          </div>
        </SeccionInfo>

        {/* Domicilio */}
        <SeccionInfo icono="home" titulo="Domicilio">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <CampoDetalle label="Calle"  value={estudiante.domicilio.calle} />
            <CampoDetalle label="Número" value={estudiante.domicilio.numero} />
          </div>
        </SeccionInfo>

        {/* Contactos de emergencia */}
        <SeccionInfo icono="emergency" titulo={`Contactos de emergencia (${estudiante.contacto_emergencia.length})`}>
          <div className="flex flex-col divide-y divide-outline-variant">
            {estudiante.contacto_emergencia.map((contacto, idx) => (
              <div
                key={idx}
                className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ${idx > 0 ? 'pt-6' : ''} ${idx < estudiante.contacto_emergencia.length - 1 ? 'pb-6' : ''}`}
              >
                {estudiante.contacto_emergencia.length > 1 && (
                  <div className="col-span-full">
                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wide">
                      Contacto {idx + 1}
                    </span>
                  </div>
                )}
                <CampoDetalle label="Nombre"   value={contacto.nombre} />
                <CampoDetalle label="Apellido" value={contacto.apellido} />
                <CampoDetalle label="CUIL"     value={contacto.cuil} />
                <CampoDetalle label="Email"    value={contacto.mail} />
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

        {/* Confirmación de eliminación */}
        {confirmEliminar && (
          <ConfirmEliminar
            onConfirmar={() => { setConfirmEliminar(false); navigate(-1); }} 
            onCancelar={() => setConfirmEliminar(false)}
          />
        )}

      </div>
    );
}

export default DetalleEstudiante;
