import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { usePersonalModal } from '../hooks/usePersonalModal';
import { useBusqueda } from '../hooks/useBusqueda';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';
import { apiFetch, ApiError } from '../services/api';
import { sincronizarAsignaciones } from '../services/asignaciones';
import { PERMISOS } from '../constants/permisos';
import { hoyISO } from '../constants/fechas';
import type { Personal } from '../types/Personal';
import type { Rol } from '../types/Rol';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import { nombreCurso, type Curso } from '../types/Curso';
import { cicloLectivoActual, type CicloLectivo } from '../types/CicloLectivo';
import type { HorarioForm } from '../types/formTypes/personalFormTypes';
import { cargoDeMayorJerarquia, rolesDeCargos } from '../constants/cargoJerarquia';
import { cursadasDisponiblesParaHorario } from '../constants/cursadasCobertura';
import PersonalModal from '../components/modals/PersonalModal';
import { BotonExportar } from '../components/elements/BotonExportar';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstadoCarga from '../components/elements/EstadoCarga';
import { Buscador } from '../components/elements/Buscador';
import { TOAST } from '../constants/toastMessages';
import { formatFecha } from '../constants/fechas';
import { normalizarBusqueda as norm } from '../constants/normalizarTexto';

import TarjetaMobile from '../components/elements/TarjetaMobile';
function GestionPersonal() {
  const navigate = useNavigate();
  const { data: personalData, recargar: recargarPersonal, loading: loadingPersonal, error: errorPersonal } = useApiFetch<Personal[]>('/personal');
  const { data: horariosData, setData: setHorarios, loading: loadingHorarios, error: errorHorarios } = useApiFetch<AsignacionHoraria[]>('/asignaciones-horarias');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useApiFetch<Cursada[]>('/cursadas');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');
  const { data: cursosData,   loading: loadingCursos,   error: errorCursos   } = useApiFetch<Curso[]>('/cursos');
  const { data: ciclosData,   loading: loadingCiclos,   error: errorCiclos   } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');
  const { data: bloquesData,  loading: loadingBloques,  error: errorBloques  } = useApiFetch<BloqueHorario[]>('/bloques-horarios');

  const personal = personalData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const cursosLista = cursosData ?? [];
  const ciclos = ciclosData ?? [];
  const cicloActualId = cicloLectivoActual(ciclos)?.id;

  // El listado de AsignacionHoraria ya trae bloques horarios y cursos.
  const horarios = horariosData ?? [];

  const horariosDe = (personalId: number) => horarios.filter(h => h.personalId === personalId);
  const esDocente = (personalId: number) => horariosDe(personalId).some(h => h.tipoCargo === 'Profesor');
  // Fecha en que cesó su último cargo: la más reciente entre las fechas de fin de sus asignaciones.
  const fechaCese = (personalId: number): string | null => {
    const fechasFin = horariosDe(personalId).map(h => h.fechaFin).filter((f): f is string => f !== null);
    if (fechasFin.length === 0) return null;
    return fechasFin.reduce((max, f) => (f > max ? f : max));
  };

  const labelCursada = (cursadaId: number): string => {
    const cursada = cursadas.find(c => c.id === cursadaId);
    if (!cursada) return '—';
    const materia = materias.find(m => m.id === cursada.materiaId)?.nombre ?? '—';
    const curso = cursosLista.find(c => c.id === cursada.cursoId);
    return `${materia} — ${curso ? nombreCurso(curso) : '—'}`;
  };

  const [personalAEliminar, setPersonalAEliminar] = useState<number | null>(null);
  const {
    busquedaPersonal, setBusquedaPersonal,
    filtroDocencia, setFiltroDocencia,
    filtroEstadoPersonal, setFiltroEstadoPersonal,
  } = useBusqueda();
  const { mostrarToast, mostrarError } = useToast();
  const { tienePermiso } = useAuth();
  // Crear la cuenta junto con el personal exige permiso de crear usuarios (solo el Administrador).
  const puedeCrearUsuario = tienePermiso(PERMISOS.USUARIOS.crear);
  const { data: rolesData } = useApiFetch<Rol[]>(puedeCrearUsuario ? '/roles' : null);
  const [contraseniaInicial, setContraseniaInicial] = useState('');
  const [errorContrasenia, setErrorContrasenia] = useState<string | undefined>(undefined);
  const puedeCrear = tienePermiso(PERMISOS.PERSONAL.crear);
  const puedeEditar = tienePermiso(PERMISOS.PERSONAL.editar);
  const puedeEliminar = tienePermiso(PERMISOS.PERSONAL.editar);

  const personalFiltrado = personal.filter(p => {
    const coincideTexto = norm(`${p.apellido} ${p.nombre}`).includes(norm(busquedaPersonal));
    const coincideDocencia =
      filtroDocencia === '' || (filtroDocencia === 'docente' ? esDocente(p.id) : !esDocente(p.id));
    const coincideEstado =
      filtroEstadoPersonal === '' || (filtroEstadoPersonal === 'activo' ? p.activo : !p.activo);
    return coincideTexto && coincideDocencia && coincideEstado;
  });

  const hayFiltrosActivos = Boolean(busquedaPersonal) || filtroDocencia !== '' || filtroEstadoPersonal !== 'activo';

  const {
    modalAbierto, modoEdicion, personalIdEditando,
    form, errores, erroresHorarios, erroresBloquesLibres,
    abrirModalNuevo, abrirModalEdicion, cerrarModal,
    handleChange, handleHorarioChange, agregarHorario, eliminarHorario,
    handleCursadaDeHorarioChange, handleToggleCursoHorario,
    handleBloqueLibreChange, handleDiasBloqueLibreChange, agregarBloqueLibre, eliminarBloqueLibre,
    validarForm,
  } = usePersonalModal();

  // Preceptor: cursos disponibles para asignar a cargo (independiente del ciclo lectivo).
  const cursoOpciones = cursosLista.filter(c => c.activo).map(c => ({ id: c.id, label: nombreCurso(c) }));

  // Profesor: elige una cursada (ocupa todos sus bloques) del ciclo lectivo actual que no esté
  // cubierta por otro profesor vigente.
  const cursadaOpciones = (horario: HorarioForm) => {
    const disponibles = cursadasDisponiblesParaHorario(
      cursadas, cicloActualId, horarios, personalIdEditando ?? undefined
    );
    // La cursada ya asignada a este horario debe seguir apareciendo aunque esté temporalmente cubierta.
    const actual = horario.cursadaId ? cursadas.find(c => c.id === Number(horario.cursadaId)) : undefined;
    const opciones = actual && !disponibles.some(c => c.id === actual.id) ? [...disponibles, actual] : disponibles;
    return opciones.map(c => ({ id: c.id, label: labelCursada(c.id) }));
  };

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = async () => {
    if (!validarForm(personalData ?? [])) return;

    const datosPersonal = {
      apellido: form.apellido,
      nombre:   form.nombre,
      email:    form.email,
      dni:      Number(form.dni),
      cuil:     form.cuil,
      telefono: form.telefono,
    };

    const rolesAsignados = rolesDeCargos(form.horarios.map(h => h.tipoCargo as AsignacionHoraria['tipoCargo']));

    // Alta con cuenta: solo si el usuario puede crearla y los cargos requieren algún rol
    // (un Auxiliar, por ejemplo, no tiene usuario).
    const conCuenta = !modoEdicion && puedeCrearUsuario && rolesAsignados.length > 0;
    if (conCuenta && contraseniaInicial.length < 8) {
      setErrorContrasenia('La contraseña debe tener al menos 8 caracteres');
      return;
    }
    setErrorContrasenia(undefined);

    const rolIds = (rolesData ?? []).filter(r => rolesAsignados.includes(r.nombre)).map(r => r.id);
    if (conCuenta && rolIds.length !== rolesAsignados.length) {
      mostrarError('No se pudieron resolver los roles de los cargos elegidos.');
      return;
    }

    try {
      const persona = modoEdicion && personalIdEditando
        ? await apiFetch<Personal>(`/personal/${personalIdEditando}`, { method: 'PUT', body: JSON.stringify(datosPersonal) })
        : await apiFetch<Personal>('/personal', {
            method: 'POST',
            body: JSON.stringify({
              ...datosPersonal,
              activo: true,
              fechaIngreso: hoyISO(),
              ...(conCuenta ? { usuario: { contrasenia: contraseniaInicial, rolIds } } : {}),
            }),
          });

      // Asignaciones horarias: un único pedido transaccional (bloques y cursos a cargo incluidos).
      const nuevosHorarios = await sincronizarAsignaciones(
        persona.id,
        form.horarios,
        [...(bloquesData ?? [])],
      );
      setHorarios(prev => [...(prev ?? []).filter(h => h.personalId !== persona.id), ...nuevosHorarios]);
      recargarPersonal();
      setContraseniaInicial('');

      cerrarModal();
      mostrarToast(modoEdicion ? TOAST.PERSONAL_MODIFICADO : TOAST.PERSONAL_CREADO);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar el personal.');
    }
  };

  // ── Eliminar (baja lógica, en cascada sobre el usuario asociado) ───────────

  const handleEliminar = async () => {
    if (!personalAEliminar) return;
    try {
      // El back desactiva también la cuenta del usuario, en la misma transacción.
      await apiFetch<Personal>(`/personal/${personalAEliminar}`, { method: 'PATCH' });
      recargarPersonal();

      mostrarToast(TOAST.PERSONAL_ELIMINADO);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo eliminar al personal.');
    } finally {
      setPersonalAEliminar(null);
    }
  };

  const handleReactivar = async (id: number) => {
    try {
      await apiFetch<Personal>(`/personal/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ activo: true }),
      });
      recargarPersonal();
      mostrarToast('Personal reactivado correctamente.');
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo reactivar al personal.');
    }
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingPersonal || loadingHorarios
    || loadingCursadas || loadingMaterias || loadingCursos || loadingCiclos || loadingBloques;
  const error   = errorPersonal   || errorHorarios
    || errorCursadas   || errorMaterias   || errorCursos   || errorCiclos   || errorBloques;
  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            Gestión de Personal
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Administrá al personal institucional y los cargos que tiene asignados.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap shrink-0">
          <BotonExportar
            ruta="/exportaciones/personal"
            parametros={{ q: busquedaPersonal, docencia: filtroDocencia, estado: filtroEstadoPersonal }}
          />
          {puedeCrear && (
            <button
              onClick={abrirModalNuevo}
              className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
            >
              <span className="material-symbols-outlined text-[1.25rem]">add</span>
              Nuevo Personal
            </button>
          )}
        </div>
      </div>

      {/* Buscador */}
      <div className="flex flex-wrap items-center gap-4">
        <Buscador value={busquedaPersonal} onChange={setBusquedaPersonal} placeholder="Buscar por nombre o apellido..." />

        {/* Filtro Docentes / No Docentes */}
        <div className="flex items-center flex-wrap gap-1 p-1 rounded-xl bg-surface-container border border-outline-variant">
          {([
            { valor: '',         label: 'Todos' },
            { valor: 'docente',  label: 'Docentes' },
            { valor: 'no-docente', label: 'No Docentes' },
          ] as const).map(opcion => (
            <button
              key={opcion.valor}
              onClick={() => setFiltroDocencia(opcion.valor)}
              className={`cursor-pointer shrink-0 px-3 py-1.5 rounded-lg font-label text-label-md transition-colors duration-150 whitespace-nowrap ${
                filtroDocencia === opcion.valor
                  ? 'bg-secondary-container/80 text-on-secondary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {opcion.label}
            </button>
          ))}
        </div>

        {/* Filtro Activos / Inactivos */}
        <div className="flex items-center flex-wrap gap-1 p-1 rounded-xl bg-surface-container border border-outline-variant">
          {([
            { valor: 'activo',   label: 'Activos' },
            { valor: 'inactivo', label: 'Inactivos' },
            { valor: '',         label: 'Todos' },
          ] as const).map(opcion => (
            <button
              key={opcion.valor}
              onClick={() => setFiltroEstadoPersonal(opcion.valor)}
              className={`cursor-pointer shrink-0 px-3 py-1.5 rounded-lg font-label text-label-md transition-colors duration-150 whitespace-nowrap ${
                filtroEstadoPersonal === opcion.valor
                  ? 'bg-secondary-container/80 text-on-secondary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {opcion.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {hayFiltrosActivos
          ? `${personalFiltrado.length} de ${personal.length} ${personal.length === 1 ? 'persona' : 'personas'} encontrada${personalFiltrado.length !== 1 ? 's' : ''}`
          : `${personal.length} ${personal.length === 1 ? 'persona' : 'personas'} en total`}
      </p>

      {/* Listado */}
      {personalFiltrado.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          {hayFiltrosActivos
            ? 'No se encontró personal que coincida con la búsqueda.'
            : 'No hay personal registrado.'}
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-surface-container border-b border-outline-variant">
                    <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Personal</th>
                    <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Email</th>
                    <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Cargos</th>
                    <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                    <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Ingreso</th>
                    <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {personalFiltrado.map(p => {
                    const horariosDePersonal = horariosDe(p.id);
                    const tiposDePersonal = Array.from(new Set(horariosDePersonal.map(h => h.tipoCargo)));
                    const tipoPrincipal = cargoDeMayorJerarquia(tiposDePersonal.map(tipo => ({ tipo })))?.tipo;
                    return (
                      <tr key={p.id} className="hover:bg-surface-container-high transition-colors duration-150">
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{p.apellido}, {p.nombre}</td>
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{p.email}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {tiposDePersonal.length === 0 ? (
                              <span className="font-body text-body-sm text-on-surface-variant">—</span>
                            ) : (
                              tiposDePersonal.map(tipo => (
                                <span
                                  key={tipo}
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium ${
                                    tipo === tipoPrincipal
                                      ? 'bg-primary text-background'
                                      : 'bg-secondary-container/50 text-on-secondary-container'
                                  }`}
                                  title={tipo === tipoPrincipal ? 'Cargo de mayor jerarquía' : undefined}
                                >
                                  {tipo}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-0.5">
                            <EstadoBadge estado={p.activo ? 'Activo' : 'Inactivo'} />
                            {!p.activo && (
                              <span className="font-body text-xs text-on-surface-variant whitespace-nowrap">
                                {fechaCese(p.id) ? `Cesó el ${formatFecha(fechaCese(p.id)!)}` : 'Cese sin fecha registrada'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{formatFecha(p.fechaIngreso)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-xs">
                            <button
                              onClick={() => navigate(`/recursos-humanos/personal/${p.id}`)}
                              className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                              title="Ver detalle"
                              aria-label="Ver detalle"
                            >
                              <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                            </button>
                            {puedeEditar && (
                            <button
                              onClick={() => abrirModalEdicion(p, horariosDePersonal)}
                              className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                              title="Editar"
                              aria-label="Editar"
                            >
                              <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                            </button>
                            )}
                            {puedeEliminar && p.activo && (
                            <button
                              onClick={() => setPersonalAEliminar(p.id)}
                              className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                              title="Dar de baja"
                              aria-label="Dar de baja"
                            >
                              <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                            </button>
                            )}
                            {puedeEditar && !p.activo && (
                            <button
                              onClick={() => handleReactivar(p.id)}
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
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {personalFiltrado.length} {personalFiltrado.length === 1 ? 'persona' : 'personas'}
                {hayFiltrosActivos && ` encontrada${personalFiltrado.length !== 1 ? 's' : ''}`}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {personalFiltrado.map(p => {
              const horariosDePersonal = horariosDe(p.id);
              const tiposDePersonal = Array.from(new Set(horariosDePersonal.map(h => h.tipoCargo)));
              const tipoPrincipal = cargoDeMayorJerarquia(tiposDePersonal.map(tipo => ({ tipo })))?.tipo;
              return (
                <TarjetaMobile
                key={p.id}
                info={
                  <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-body text-body-sm text-on-surface font-medium">{p.apellido}, {p.nombre}</p>
                        {!p.activo && <EstadoBadge estado="Inactivo" />}
                      </div>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">{p.email}</p>
                    </div>
                }
                acciones={
                  <>
                    <button
                        onClick={() => navigate(`/recursos-humanos/personal/${p.id}`)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title="Ver detalle"
                        aria-label="Ver detalle"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                      </button>
                      {puedeEditar && (
                      <button
                        onClick={() => abrirModalEdicion(p, horariosDePersonal)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title="Editar"
                        aria-label="Editar"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                      </button>
                      )}
                      {puedeEliminar && p.activo && (
                      <button
                        onClick={() => setPersonalAEliminar(p.id)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                        title="Dar de baja"
                        aria-label="Dar de baja"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                      </button>
                      )}
                      {puedeEditar && !p.activo && (
                      <button
                        onClick={() => handleReactivar(p.id)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title="Reactivar"
                        aria-label="Reactivar"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">restart_alt</span>
                      </button>
                      )}
                  </>
                }
              >
                  {/* Cargos + fecha de ingreso: siempre visibles, se acomodan solas */}
                  <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tiposDePersonal.length === 0 ? (
                        <span className="font-body text-body-sm text-on-surface-variant">Sin cargos asignados</span>
                      ) : (
                        tiposDePersonal.map(tipo => (
                          <span
                            key={tipo}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium ${
                              tipo === tipoPrincipal
                                ? 'bg-primary text-background'
                                : 'bg-secondary-container/50 text-on-secondary-container'
                            }`}
                            title={tipo === tipoPrincipal ? 'Cargo de mayor jerarquía' : undefined}
                          >
                            {tipo}
                          </span>
                        ))
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <p className="font-body text-xs text-on-surface-variant whitespace-nowrap">
                        Ingreso: {formatFecha(p.fechaIngreso)}
                      </p>
                      {!p.activo && (
                        <p className="font-body text-xs text-on-surface-variant whitespace-nowrap">
                          {fechaCese(p.id) ? `Cesó el ${formatFecha(fechaCese(p.id)!)}` : 'Cese sin fecha registrada'}
                        </p>
                      )}
                    </div>
                  </div>
                
              </TarjetaMobile>
              );
            })}
          </div>
        </>
      )}

      {/* Modal nuevo / edición */}
      {modalAbierto && (
        <PersonalModal
          modoEdicion={modoEdicion}
          form={form}
          errores={errores}
          erroresHorarios={erroresHorarios}
          erroresBloquesLibres={erroresBloquesLibres}
          cursadaOpciones={cursadaOpciones}
          cursoOpciones={cursoOpciones}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
          contrasenia={puedeCrearUsuario ? contraseniaInicial : undefined}
          onContrasenia={puedeCrearUsuario ? setContraseniaInicial : undefined}
          errorContrasenia={errorContrasenia}
          onHorarioChange={handleHorarioChange}
          onAgregarHorario={agregarHorario}
          onEliminarHorario={eliminarHorario}
          onCursadaDeHorarioChange={handleCursadaDeHorarioChange}
          onToggleCursoHorario={handleToggleCursoHorario}
          onBloqueLibreChange={handleBloqueLibreChange}
          onDiasBloqueLibreChange={handleDiasBloqueLibreChange}
          onAgregarBloqueLibre={agregarBloqueLibre}
          onEliminarBloqueLibre={eliminarBloqueLibre}
        />
      )}

      {/* Modal confirmación de eliminación */}
      {personalAEliminar !== null && (
        <ConfirmEliminar
          titulo="Dar de baja Personal"
          mensaje="¿Estás seguro de que querés dar de baja a esta persona? También se desactiva su usuario, y se conserva su historial."
          textoConfirmar="Dar de baja"
          onConfirmar={handleEliminar}
          onCancelar={() => setPersonalAEliminar(null)}
        />
      )}

    </div>
  );
}

export default GestionPersonal;
