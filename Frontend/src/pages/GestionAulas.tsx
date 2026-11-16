import { useState } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import { useAulaModal } from '../hooks/useAulaModal';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';
import { apiFetch, ApiError } from '../services/api';
import { PERMISOS } from '../constants/permisos';
import type { Aula } from '../types/Aula';
import AulaModal from '../components/modals/AulaModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstadoCarga from '../components/elements/EstadoCarga';
import FiltroEstadoActivo, { type ValorEstadoActivo } from '../components/elements/FiltroEstadoActivo';
import { TOAST } from '../constants/toastMessages';

import TarjetaMobile from '../components/elements/TarjetaMobile';
function GestionAulas() {
  const { data: aulasData, setData: setAulas, loading, error } = useApiFetch<Aula[]>('/aulas');
  const [filtroEstado, setFiltroEstado] = useState<ValorEstadoActivo>('activo');
  const todasAulas = aulasData ?? [];
  const aulas = todasAulas.filter(a =>
    filtroEstado === '' ? true : filtroEstado === 'activo' ? a.habilitada : !a.habilitada
  );

  const [aulaAEliminar, setAulaAEliminar] = useState<number | null>(null);
  const { mostrarToast, mostrarError } = useToast();
  const { tienePermiso } = useAuth();
  const puedeCrear = tienePermiso(PERMISOS.AULAS.crear);
  const puedeEditar = tienePermiso(PERMISOS.AULAS.editar);
  const puedeEliminar = tienePermiso(PERMISOS.AULAS.editar);

  const {
    modalAbierto, modoEdicion, idEditando,
    form, errores,
    abrirModalNuevo, abrirModalEdicion, cerrarModal,
    handleChange, validarForm,
  } = useAulaModal();

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = async () => {
    if (!validarForm(todasAulas)) return;

    try {
      if (modoEdicion && idEditando !== null) {
        const actualizada = await apiFetch<Aula>(`/aulas/${idEditando}`, {
          method: 'PUT',
          body: JSON.stringify({ nombre: form.nombre, capacidad: Number(form.capacidad) }),
        });
        setAulas(prev => (prev ?? []).map(a => a.id === idEditando ? actualizada : a));
        cerrarModal();
        mostrarToast(TOAST.AULA_MODIFICADA);
      } else {
        const creada = await apiFetch<Aula>('/aulas', {
          method: 'POST',
          body: JSON.stringify({ nombre: form.nombre, capacidad: Number(form.capacidad), habilitada: true }),
        });
        setAulas(prev => [...(prev ?? []), creada]);
        cerrarModal();
        mostrarToast(TOAST.AULA_CREADA);
      }
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar el aula.');
    }
  };

  // ── Eliminar (baja lógica) ────────────────────────────────────────────────

  const handleEliminar = async () => {
    if (aulaAEliminar === null) return;
    try {
      const desactivada = await apiFetch<Aula>(`/aulas/${aulaAEliminar}`, { method: 'PATCH' });
      setAulas(prev => (prev ?? []).map(a => a.id === aulaAEliminar ? desactivada : a));
      mostrarToast(TOAST.AULA_ELIMINADA);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo eliminar el aula.');
    } finally {
      setAulaAEliminar(null);
    }
  };

  const handleReactivar = async (id: number) => {
    try {
      const reactivada = await apiFetch<Aula>(`/aulas/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ habilitada: true }),
      });
      setAulas(prev => (prev ?? []).map(a => a.id === id ? reactivada : a));
      mostrarToast('Aula reactivada correctamente.');
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo reactivar el aula.');
    }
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
            Gestión de Aulas
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Administrá las aulas disponibles en el sistema.
          </p>
        </div>
        {puedeCrear && (
          <button
            onClick={abrirModalNuevo}
            className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
          >
            <span className="material-symbols-outlined text-[1.25rem]">add</span>
            Nueva Aula
          </button>
        )}
      </div>

      {/* Filtro por estado y contador */}
      <div className="-mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-body-sm text-on-surface-variant">
          {aulas.length} {aulas.length === 1 ? 'aula' : 'aulas'} en total
        </p>
        <FiltroEstadoActivo
          valor={filtroEstado}
          onChange={setFiltroEstado}
          etiquetas={{ activo: 'Habilitadas', inactivo: 'Inhabilitadas', todos: 'Todas' }}
        />
      </div>

      {/* Listado */}
      {aulas.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          No hay aulas registradas.
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Nombre</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Capacidad</th>
                  <th className="w-full"></th>
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {aulas.map(aula => (
                  <tr key={aula.id} className="hover:bg-surface-container-high transition-colors duration-150">
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span>{aula.nombre}</span>
                        {!aula.habilitada && <EstadoBadge estado="Inactivo" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{aula.capacidad} estudiantes</td>
                    <td></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-xs">
                        {puedeEditar && aula.habilitada && (
                        <button
                          onClick={() => abrirModalEdicion(aula)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title="Editar"
                          aria-label="Editar"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                        </button>
                        )}
                        {puedeEliminar && aula.habilitada && (
                        <button
                          onClick={() => setAulaAEliminar(aula.id)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                          title="Dar de baja"
                          aria-label="Dar de baja"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                        </button>
                        )}
                        {puedeEditar && !aula.habilitada && (
                        <button
                          onClick={() => handleReactivar(aula.id)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title="Reactivar"
                          aria-label="Reactivar"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">restart_alt</span>
                        </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {aulas.length} {aulas.length === 1 ? 'aula' : 'aulas'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {aulas.map(aula => (
              <TarjetaMobile
                key={aula.id}
                info={
                  <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-body text-body-sm text-on-surface font-medium">{aula.nombre}</p>
                  <span className="font-body text-xs text-on-surface-variant">{aula.capacidad} estudiantes</span>
                  {!aula.habilitada && <EstadoBadge estado="Inactivo" />}
                </div>
                }
                acciones={
                  <>
                    {puedeEditar && aula.habilitada && (
                  <button
                    onClick={() => abrirModalEdicion(aula)}
                    className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                    title="Editar"
                    aria-label="Editar"
                  >
                    <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                  </button>
                  )}
                  {puedeEliminar && aula.habilitada && (
                  <button
                    onClick={() => setAulaAEliminar(aula.id)}
                    className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                    title="Dar de baja"
                    aria-label="Dar de baja"
                  >
                    <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                  </button>
                  )}
                  {puedeEditar && !aula.habilitada && (
                  <button
                    onClick={() => handleReactivar(aula.id)}
                    className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                    title="Reactivar"
                    aria-label="Reactivar"
                  >
                    <span className="material-symbols-outlined text-[1.25rem]">restart_alt</span>
                  </button>
                  )}
                  </>
                }
              />
            ))}
          </div>
        </>
      )}

      {/* Modal nuevo / edición */}
      {modalAbierto && (
        <AulaModal
          modoEdicion={modoEdicion}
          form={form}
          errores={errores}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
        />
      )}

      {/* Modal confirmación de eliminación */}
      {aulaAEliminar !== null && (
        <ConfirmEliminar
          titulo="Dar de baja Aula"
          mensaje="¿Estás seguro de que querés dar de baja esta aula? Dejará de aparecer en los listados, pero se conserva su historial."
          textoConfirmar="Dar de baja"
          onConfirmar={handleEliminar}
          onCancelar={() => setAulaAEliminar(null)}
        />
      )}

    </div>
  );
}

export default GestionAulas;
