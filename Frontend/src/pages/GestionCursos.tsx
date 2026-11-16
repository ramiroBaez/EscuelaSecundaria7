import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useCursoModal } from '../hooks/useCursoModal';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';
import { PERMISOS } from '../constants/permisos';
import { apiFetch, ApiError } from '../services/api';
import { nombreCurso, type Curso, type Turno } from '../types/Curso';
import type { Orientacion } from '../types/Orientacion';
import { NIVELES_OPCIONES, turnoLabel } from '../constants/cursoForm';
import CursoModal from '../components/modals/CursoModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstadoCarga from '../components/elements/EstadoCarga';
import FiltroEstadoActivo, { type ValorEstadoActivo } from '../components/elements/FiltroEstadoActivo';
import { TOAST } from '../constants/toastMessages';

import TarjetaMobile from '../components/elements/TarjetaMobile';
function GestionCursos() {
  const navigate = useNavigate();
  const { data: cursosData, setData: setCursos, loading: loadingCursos, error: errorCursos } = useApiFetch<Curso[]>('/cursos');
  const { data: orientacionesData, loading: loadingOrientaciones, error: errorOrientaciones } = useApiFetch<Orientacion[]>('/orientaciones');
  const [filtroEstado, setFiltroEstado] = useState<ValorEstadoActivo>('activo');
  const todosCursos = cursosData ?? [];
  const cursos = todosCursos.filter(c =>
    filtroEstado === '' ? true : filtroEstado === 'activo' ? c.activo : !c.activo
  );
  const orientaciones = orientacionesData ?? [];

  const [cursoAEliminar, setCursoAEliminar] = useState<number | null>(null);
  const [filtroNivel, setFiltroNivel] = useState<number | ''>('');
  const [filtroNivelOpen, setFiltroNivelOpen] = useState(false);
  const filtroNivelRef = useRef<HTMLDivElement>(null);
  const [filtroOrientacion, setFiltroOrientacion] = useState<number | ''>('');
  const [filtroOrientacionOpen, setFiltroOrientacionOpen] = useState(false);
  const filtroOrientacionRef = useRef<HTMLDivElement>(null);
  const { mostrarToast, mostrarError } = useToast();
  const { tienePermiso } = useAuth();
  const puedeCrear = tienePermiso(PERMISOS.CURSOS.crear);
  const puedeEditar = tienePermiso(PERMISOS.CURSOS.editar);
  const puedeEliminar = tienePermiso(PERMISOS.CURSOS.editar);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filtroNivelRef.current && !filtroNivelRef.current.contains(e.target as Node)) setFiltroNivelOpen(false);
      if (filtroOrientacionRef.current && !filtroOrientacionRef.current.contains(e.target as Node)) setFiltroOrientacionOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const seleccionarFiltroNivel = (valor: number | '') => {
    setFiltroNivel(valor);
    setFiltroNivelOpen(false);
  };

  const seleccionarFiltroOrientacion = (valor: number | '') => {
    setFiltroOrientacion(valor);
    setFiltroOrientacionOpen(false);
  };

  const nombreOrientacion = (orientacionId?: number): string | undefined =>
    orientacionId != null ? orientaciones.find(e => e.id === orientacionId)?.nombre : undefined;

  const {
    modalAbierto, modoEdicion, idEditando,
    form, errores,
    abrirModalNuevo, abrirModalEdicion, cerrarModal,
    handleChange, validarForm,
  } = useCursoModal();

  const cursosFiltrados = cursos.filter(c =>
    (filtroNivel === '' || c.nivel === filtroNivel) &&
    (filtroOrientacion === '' || c.orientacionId === filtroOrientacion)
  );
  const hayFiltrosActivos = filtroNivel !== '' || filtroOrientacion !== '' || filtroEstado !== 'activo';

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = async () => {
    if (!validarForm(todosCursos)) return;

    // Solo los cursos de 4to a 6to año llevan orientación; para el resto queda sin definir.
    const nivel = Number(form.nivel);
    const orientacionId = nivel >= 4 && nivel <= 6 && form.orientacionId
      ? Number(form.orientacionId)
      : null;
    const orientacionElegida = orientacionId !== null ? orientaciones.find(o => o.id === orientacionId) ?? null : null;
    // Se manda `orientacionId: null` explícito cuando no lleva orientación: así, al bajar un
    // curso de nivel (de 4.° a 3.°, por ejemplo), la orientación que tenía se borra en el back.
    const datosCurso = {
      nivel, nombre: form.nombre, turno: form.turno as Turno,
      orientacionId,
    };

    // POST/PUT no devuelven la orientación anidada (solo el listado y el detalle la incluyen):
    // se reconstruye acá con lo que ya tenemos, en vez de perderla del estado local.
    try {
      if (modoEdicion && idEditando !== null) {
        const actualizado = await apiFetch<Curso>(`/cursos/${idEditando}`, {
          method: 'PUT',
          body: JSON.stringify(datosCurso),
        });
        setCursos(prev => (prev ?? []).map(c => c.id === idEditando ? { ...actualizado, orientacion: orientacionElegida } : c));
        cerrarModal();
        mostrarToast(TOAST.CURSO_MODIFICADO);
      } else {
        const creado = await apiFetch<Curso>('/cursos', {
          method: 'POST',
          body: JSON.stringify({ ...datosCurso, activo: true }),
        });
        setCursos(prev => [...(prev ?? []), { ...creado, orientacion: orientacionElegida }]);
        cerrarModal();
        mostrarToast(TOAST.CURSO_CREADO);
      }
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar el curso.');
    }
  };

  // ── Eliminar (baja lógica) ────────────────────────────────────────────────

  const handleEliminar = async () => {
    if (cursoAEliminar === null) return;
    const cursoActual = todosCursos.find(c => c.id === cursoAEliminar);
    try {
      const desactivado = await apiFetch<Curso>(`/cursos/${cursoAEliminar}`, { method: 'PATCH' });
      setCursos(prev => (prev ?? []).map(c =>
        c.id === cursoAEliminar ? { ...desactivado, orientacion: cursoActual?.orientacion ?? c.orientacion } : c
      ));
      mostrarToast(TOAST.CURSO_ELIMINADO);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo eliminar el curso.');
    } finally {
      setCursoAEliminar(null);
    }
  };

  const handleReactivar = async (id: number) => {
    const cursoActual = todosCursos.find(c => c.id === id);
    try {
      const reactivado = await apiFetch<Curso>(`/cursos/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ activo: true }),
      });
      setCursos(prev => (prev ?? []).map(c =>
        c.id === id ? { ...reactivado, orientacion: cursoActual?.orientacion ?? c.orientacion } : c
      ));
      mostrarToast('Curso reactivado correctamente.');
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo reactivar el curso.');
    }
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingCursos || loadingOrientaciones;
  const error = errorCursos || errorOrientaciones;
  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            Gestión de Cursos
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Administrá los cursos disponibles en el sistema.
          </p>
        </div>
        {puedeCrear && (
          <button
            onClick={abrirModalNuevo}
            className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
          >
            <span className="material-symbols-outlined text-[1.25rem]">add</span>
            Nuevo Curso
          </button>
        )}
      </div>

      {/* Filtros por nivel y orientación — dropdowns estilo MateriaModal */}
      <div className="-mt-4 flex flex-wrap items-start gap-3">
        <div ref={filtroNivelRef} className="relative inline-block w-full max-w-55">
          <button
            type="button"
            onClick={() => setFiltroNivelOpen(prev => !prev)}
            style={filtroNivel === '' ? { backgroundColor: 'var(--background)' } : undefined}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
              filtroNivel !== ''
                ? 'bg-secondary-container/80 text-on-secondary-container font-semibold border-transparent'
                : 'border-outline-variant'
            }`}
          >
            <span style={filtroNivel === '' ? { color: 'var(--on-surface-variant)' } : undefined}>
              {filtroNivel !== '' ? `${filtroNivel}° nivel` : 'Todos los niveles'}
            </span>
            <span className={`material-symbols-outlined text-[1.1rem] leading-none transition-transform duration-200 ${
              filtroNivel !== '' ? 'text-on-secondary-container' : 'text-on-surface-variant'
            } ${filtroNivelOpen ? 'rotate-180' : ''}`}>
              expand_more
            </span>
          </button>

          <div
            className={`absolute z-10 w-full mt-1 bg-background border border-outline-variant rounded-lg shadow-md grid transition-all duration-300 ease-in-out ${filtroNivelOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
          >
            <ul className="max-h-60 overflow-y-auto scrollbar-custom">
              <li>
                <button
                  type="button"
                  onClick={() => seleccionarFiltroNivel('')}
                  className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                    filtroNivel === ''
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  Todos los niveles
                </button>
              </li>
              {NIVELES_OPCIONES.map(n => (
                <li key={n}>
                  <button
                    type="button"
                    onClick={() => seleccionarFiltroNivel(n)}
                    className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                      filtroNivel === n
                        ? 'bg-secondary-container text-on-secondary-container font-semibold'
                        : 'text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {n}° nivel
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Filtro por orientación — solo aplica a cursos de 4to a 6to año */}
        <div ref={filtroOrientacionRef} className="relative inline-block w-full max-w-55">
          <button
            type="button"
            onClick={() => setFiltroOrientacionOpen(prev => !prev)}
            style={filtroOrientacion === '' ? { backgroundColor: 'var(--background)' } : undefined}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
              filtroOrientacion !== ''
                ? 'bg-secondary-container/80 text-on-secondary-container font-semibold border-transparent'
                : 'border-outline-variant'
            }`}
          >
            <span style={filtroOrientacion === '' ? { color: 'var(--on-surface-variant)' } : undefined}>
              {filtroOrientacion !== '' ? nombreOrientacion(filtroOrientacion) : 'Todas las orientaciones'}
            </span>
            <span className={`material-symbols-outlined text-[1.1rem] leading-none transition-transform duration-200 ${
              filtroOrientacion !== '' ? 'text-on-secondary-container' : 'text-on-surface-variant'
            } ${filtroOrientacionOpen ? 'rotate-180' : ''}`}>
              expand_more
            </span>
          </button>

          <div
            className={`absolute z-10 w-full mt-1 bg-background border border-outline-variant rounded-lg shadow-md grid transition-all duration-300 ease-in-out ${filtroOrientacionOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
          >
            <ul className="max-h-60 overflow-y-auto scrollbar-custom">
              <li>
                <button
                  type="button"
                  onClick={() => seleccionarFiltroOrientacion('')}
                  className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                    filtroOrientacion === ''
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  Todas las orientaciones
                </button>
              </li>
              {orientaciones.map(esp => (
                <li key={esp.id}>
                  <button
                    type="button"
                    onClick={() => seleccionarFiltroOrientacion(esp.id)}
                    className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                      filtroOrientacion === esp.id
                        ? 'bg-secondary-container text-on-secondary-container font-semibold'
                        : 'text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {esp.nombre}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <FiltroEstadoActivo valor={filtroEstado} onChange={setFiltroEstado} />
      </div>

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {hayFiltrosActivos
          ? `${cursosFiltrados.length} de ${cursos.length} ${cursos.length === 1 ? 'curso' : 'cursos'} encontrado${cursosFiltrados.length !== 1 ? 's' : ''}`
          : `${cursos.length} ${cursos.length === 1 ? 'curso' : 'cursos'} en total`}
      </p>

      {/* Listado */}
      {cursosFiltrados.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          {hayFiltrosActivos
            ? 'No se encontraron cursos para los filtros seleccionados.'
            : 'No hay cursos registrados.'}
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Curso</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Turno</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Orientación</th>
                  <th className="w-full"></th>
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {cursosFiltrados.map(curso => (
                  <tr key={curso.id} className="hover:bg-surface-container-high transition-colors duration-150">
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span>{nombreCurso(curso)}</span>
                        {!curso.activo && <EstadoBadge estado="Inactivo" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                        {turnoLabel(curso.turno)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                      {curso.orientacion?.nombre ?? '—'}
                    </td>
                    <td></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-xs">
                        <button
                          onClick={() => navigate(`/estructura-institucional/cursos/${curso.id}/cursadas`)}
                          title="Ver detalle"
                          aria-label="Ver detalle"
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                        </button>
                        <button
                          onClick={() => navigate(`/estructura-institucional/cursos/${curso.id}/matriculados`)}
                          title="Ver matriculados"
                          aria-label="Ver matriculados"
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">groups</span>
                        </button>
                        <button
                          onClick={() => navigate(`/estructura-institucional/cursos/${curso.id}/totalizadora`)}
                          title="Totalizadora"
                          aria-label="Totalizadora"
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">title</span>
                        </button>
                        {puedeEditar && curso.activo && (
                        <button
                          onClick={() => abrirModalEdicion(curso)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title="Editar"
                          aria-label="Editar"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                        </button>
                        )}
                        {puedeEliminar && curso.activo && (
                        <button
                          onClick={() => setCursoAEliminar(curso.id)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                          title="Dar de baja"
                          aria-label="Dar de baja"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                        </button>
                        )}
                        {puedeEditar && !curso.activo && (
                        <button
                          onClick={() => handleReactivar(curso.id)}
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
                {cursosFiltrados.length} {cursosFiltrados.length === 1 ? 'curso' : 'cursos'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {cursosFiltrados.map(curso => (
              <TarjetaMobile
                key={curso.id}
                info={
                  <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-body text-body-sm text-on-surface font-medium">{nombreCurso(curso)}</p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                    {turnoLabel(curso.turno)}
                  </span>
                  {curso.orientacion && (
                    <span className="font-body text-xs text-on-surface-variant">{curso.orientacion.nombre}</span>
                  )}
                  {!curso.activo && <EstadoBadge estado="Inactivo" />}
                </div>
                }
                acciones={
                  <>
                    <button
                    onClick={() => navigate(`/estructura-institucional/cursos/${curso.id}/cursadas`)}
                    title="Ver detalle"
                    aria-label="Ver detalle"
                    className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                  >
                    <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                  </button>
                  <button
                    onClick={() => navigate(`/estructura-institucional/cursos/${curso.id}/matriculados`)}
                    title="Ver matriculados"
                    aria-label="Ver matriculados"
                    className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                  >
                    <span className="material-symbols-outlined text-[1.25rem]">groups</span>
                  </button>
                  <button
                    onClick={() => navigate(`/estructura-institucional/cursos/${curso.id}/totalizadora`)}
                    title="Totalizadora"
                    aria-label="Totalizadora"
                    className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                  >
                    <span className="material-symbols-outlined text-[1.25rem]">title</span>
                  </button>
                  {puedeEditar && curso.activo && (
                  <button
                    onClick={() => abrirModalEdicion(curso)}
                    className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                    title="Editar"
                    aria-label="Editar"
                  >
                    <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                  </button>
                  )}
                  {puedeEliminar && curso.activo && (
                  <button
                    onClick={() => setCursoAEliminar(curso.id)}
                    className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                    title="Dar de baja"
                    aria-label="Dar de baja"
                  >
                    <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                  </button>
                  )}
                  {puedeEditar && !curso.activo && (
                  <button
                    onClick={() => handleReactivar(curso.id)}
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
        <CursoModal
          modoEdicion={modoEdicion}
          form={form}
          errores={errores}
          // Solo orientaciones activas (más la que el curso ya tiene, para no perderla al editar).
          orientacionOpciones={orientaciones.filter(o => o.activo || String(o.id) === form.orientacionId)}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
        />
      )}

      {/* Modal confirmación de eliminación */}
      {cursoAEliminar !== null && (
        <ConfirmEliminar
          titulo="Dar de baja Curso"
          mensaje="¿Estás seguro de que querés dar de baja este curso? Dejará de aparecer en los listados, pero se conserva su historial."
          textoConfirmar="Dar de baja"
          onConfirmar={handleEliminar}
          onCancelar={() => setCursoAEliminar(null)}
        />
      )}

    </div>
  );
}

export default GestionCursos;
