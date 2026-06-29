import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import type { Estudiante } from '../types/Estudiante';
import { estudianteSchema, contactoEmergenciaSchema } from '../types/schemas/estudianteSchema';
import type {
  FormEstudiante,
  ErroresPrincipales,
  ErroresContacto,
  ContactoForm,
} from '../types/estudianteFormTypes';
import { contactoVacio, formVacio, formatCuil } from '../types/estudianteFormTypes';
import EstadoBadge from '../components/EstadoBadge';
import EstudianteModal from '../components/EstudianteModal';
import ConfirmEliminar from '../components/ConfirmEliminar';

function GestionEstudiantes() {
  const navigate = useNavigate();
  const { data: dataCargada, loading, error } = useFetch<Estudiante[]>('/data/estudiantes.json');

  const [estudiantes, setEstudiantes]     = useState<Estudiante[]>([]);
  const [busqueda, setBusqueda]           = useState<string>('');
  const [modalAbierto, setModalAbierto]   = useState(false);
  const [modoEdicion, setModoEdicion]     = useState(false);
  const [legajoEditando, setLegajoEditando] = useState<number | null>(null);
  const [form, setForm]                   = useState<FormEstudiante>(formVacio);
  const [errores, setErrores]             = useState<ErroresPrincipales>({});
  const [erroresContactos, setErroresContactos] = useState<ErroresContacto[]>([{}]);
  const [estudianteAEliminar, setEstudianteAEliminar] = useState<number | null>(null);
  const [toastVisible, setToastVisible]   = useState(false);

  useEffect(() => {
    if (dataCargada) setEstudiantes(dataCargada);
  }, [dataCargada]);

  const estudiantesFiltrados = estudiantes.filter(est =>
    `${est.apellido} ${est.nombre}`.toLowerCase().includes(busqueda.toLowerCase())
  );

  // ── Handlers del modal ────────────────────────────────────────────────────

  const abrirModalNuevo = () => {
    setForm({ ...formVacio, contactos: [{ ...contactoVacio }] });
    setErrores({});
    setErroresContactos([{}]);
    setModoEdicion(false);
    setLegajoEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (est: Estudiante) => {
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
    setModoEdicion(true);
    setLegajoEditando(est.legajo);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacio, contactos: [{ ...contactoVacio }] });
    setErrores({});
    setErroresContactos([{}]);
  };

  // ── Handlers de campos ────────────────────────────────────────────────────

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const formatted = name === 'cuil' ? formatCuil(value) : value;
    setForm(prev => ({ ...prev, [name]: formatted }));
    if (errores[name as keyof ErroresPrincipales]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleContactoChange = (idx: number, campo: keyof ContactoForm, valor: string) => {
    const formatted = campo === 'cuil' ? formatCuil(valor) : valor;
    setForm(prev => {
      const contactos = [...prev.contactos];
      contactos[idx] = { ...contactos[idx], [campo]: formatted };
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

  // ── Guardar ───────────────────────────────────────────────────────────────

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

    setErrores({});
    setErroresContactos(contactos.map(() => ({})));

    if (modoEdicion && legajoEditando !== null) {
      setEstudiantes(prev =>
        prev.map(est =>
          est.legajo === legajoEditando
            ? {
                ...est,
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
            : est
        )
      );
      cerrarModal();
    } else {
      cerrarModal();
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 3500);
    }
  };

  // ── Eliminar ──────────────────────────────────────────────────────────────

  const handleEliminar = () => {
    if (estudianteAEliminar === null) return;
    setEstudiantes(prev => prev.filter(est => est.legajo !== estudianteAEliminar));
    setEstudianteAEliminar(null);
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

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            Gestión de Estudiantes
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Administra el listado de estudiantes del sistema.
          </p>
        </div>
        <button
          onClick={abrirModalNuevo}
          className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
        >
          <span className="material-symbols-outlined text-[1.25rem]">add</span>
          Nuevo Estudiante
        </button>
      </div>

      {/* Buscador */}
      <div style={{ position: 'relative', width: '100%', maxWidth: '480px' }}>
        <span
          className="material-symbols-outlined"
          style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
            fontSize: '20px',
            color: 'var(--on-surface-variant)',
            lineHeight: 1,
          }}
          aria-hidden="true"
        >
          search
        </span>
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre o apellido..."
          style={{
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
            paddingTop: '8px',
            paddingBottom: '8px',
            paddingLeft: '44px',
            paddingRight: '16px',
            color: 'var(--on-surface)',
            backgroundColor: 'var(--surface-container)',
            border: '1px solid var(--outline-variant)',
            borderRadius: '12px',
            fontSize: '14px',
            fontFamily: 'inherit',
            outline: 'none',
          }}
        />
      </div>

      {/* Tabla */}
      <div className="bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-surface-container border-b border-outline-variant">
              <th className="hidden sm:table-cell text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Apellido</th>
              <th className="hidden md:table-cell text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Nombre</th>
              <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Legajo</th>
              <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
              <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {estudiantesFiltrados.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
                  {busqueda
                    ? 'No se encontraron estudiantes que coincidan con la búsqueda.'
                    : 'No hay estudiantes registrados.'}
                </td>
              </tr>
            ) : (
              estudiantesFiltrados.map(est => (
                <tr key={est.legajo} className="hover:bg-surface-container-high transition-colors duration-150">
                  <td className="hidden sm:table-cell px-4 py-3 font-body text-body-sm text-on-surface font-medium">{est.apellido}</td>
                  <td className="hidden md:table-cell px-4 py-3 font-body text-body-sm text-on-surface">{est.nombre}</td>
                  <td className="px-4 py-3 font-body text-body-sm text-on-surface">{est.legajo}</td>
                  <td className="px-4 py-3">
                    <EstadoBadge estado={est.estado_estudiante} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-xs">
                      <button
                        onClick={() => navigate(`/trayectorias-estudiantiles/estudiantes/${est.legajo}`)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title="Ver detalle"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                      </button>
                      <button
                        onClick={() => abrirModalEdicion(est)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title="Editar"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                      </button>
                      <button
                        onClick={() => setEstudianteAEliminar(est.legajo)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                        title="Eliminar"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
          <p className="font-body text-body-sm text-on-surface-variant">
            {estudiantesFiltrados.length}{' '}
            {estudiantesFiltrados.length === 1 ? 'estudiante' : 'estudiantes'}
            {busqueda && ` encontrado${estudiantesFiltrados.length !== 1 ? 's' : ''}`}
          </p>
        </div>
      </div>

      {/* Modal nuevo / edición */}
      {modalAbierto && (
        <EstudianteModal
          modoEdicion={modoEdicion}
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

      {/* Modal confirmación de eliminación */}
      {estudianteAEliminar !== null && (
        <ConfirmEliminar
          onConfirmar={handleEliminar}
          onCancelar={() => setEstudianteAEliminar(null)}
        />
      )}

      {/* Toast de éxito */}
      <div
        className={`fixed bottom-6 right-6 z-[9999] flex items-center gap-3 bg-background border border-outline-variant rounded-xl px-4 py-3 shadow-md transition-all duration-300 ${
          toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <span className="material-symbols-outlined text-primary text-[1.25rem]">check_circle</span>
        <p className="font-body text-body-sm text-on-surface">
          Estudiante registrado exitosamente.
        </p>
      </div>

    </div>
  );
}

export default GestionEstudiantes;
