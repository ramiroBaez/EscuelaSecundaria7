import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useEstudianteModal } from '../hooks/useEstudianteModal';
import { useBusqueda } from '../context/BusquedaContext';
import { useToast } from '../context/ToastContext';
import type { Estudiante } from '../types/Estudiante';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstudianteModal from '../components/modals/EstudianteModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoCarga from '../components/elements/EstadoCarga';
import { TOAST } from '../constants/toastMessages';

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function GestionEstudiantes() {
  const navigate = useNavigate();
  const { data: dataCargada, loading, error } = useFetch<Estudiante[]>('/data/estudiantes.json');

  const [estudiantes, setEstudiantes]               = useState<Estudiante[]>([]);
  const [estudianteAEliminar, setEstudianteAEliminar] = useState<number | null>(null);

  // Lee la búsqueda desde el contexto global en lugar de estado local.
  // Ventaja: el texto se conserva al navegar a DetalleEstudiante y volver.
  const { busqueda, setBusqueda } = useBusqueda();
  const { mostrarToast } = useToast();

  const {
    modalAbierto, modoEdicion, legajoEditando,
    form, errores, erroresContactos,
    abrirModalNuevo, abrirModalEdicion, cerrarModal,
    handleChange, handleContactoChange,
    agregarContacto, eliminarContacto,
    validarForm,
  } = useEstudianteModal();

  useEffect(() => {
    if (dataCargada) setEstudiantes(dataCargada);
  }, [dataCargada]);

  const estudiantesFiltrados = estudiantes.filter(est =>
    norm(`${est.apellido} ${est.nombre}`).includes(norm(busqueda))
  );

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = () => {
    if (!validarForm()) return;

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
      mostrarToast(TOAST.ESTUDIANTE_MODIFICADO);
    } else {
      cerrarModal();
      mostrarToast(TOAST.ESTUDIANTE_CREADO);
    }
  };

  // ── Eliminar ──────────────────────────────────────────────────────────────

  const handleEliminar = () => {
    if (estudianteAEliminar === null) return;
    setEstudiantes(prev => prev.filter(est => est.legajo !== estudianteAEliminar));
    setEstudianteAEliminar(null);
    mostrarToast(TOAST.ESTUDIANTE_ELIMINADO);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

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

      {/* Contador superior */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {busqueda
          ? `${estudiantesFiltrados.length} de ${estudiantes.length} ${estudiantes.length === 1 ? 'estudiante' : 'estudiantes'} encontrado${estudiantesFiltrados.length !== 1 ? 's' : ''}`
          : `${estudiantes.length} ${estudiantes.length === 1 ? 'estudiante' : 'estudiantes'} en total`}
      </p>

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


    </div>
  );
}

export default GestionEstudiantes;
