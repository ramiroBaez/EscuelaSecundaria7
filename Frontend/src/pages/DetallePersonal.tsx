import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { usePersonalModal } from '../hooks/usePersonalModal';
import { useToast } from '../hooks/useToast';
import type { Personal } from '../types/Personal';
import type { AsignacionCargo } from '../types/AsignacionCargo';
import type { Usuario } from '../types/Usuario';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { Licencia } from '../types/Licencia';
import { nombreCurso, type Curso } from '../types/Curso';
import { nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import { nombreBloqueHorario, type BloqueHorario } from '../types/BloqueHorario';
import { cargoDeMayorJerarquia, ROL_POR_CARGO, tieneCargoConAsignacionHoraria } from '../constants/cargoJerarquia';
import { formatFecha } from '../constants/fechas';
import SeccionInfo from '../components/elements/SeccionInfo';
import CampoDetalle from '../components/elements/CampoDetalle';
import EstadoBadge from '../components/elements/EstadoBadge';
import PersonalModal from '../components/modals/PersonalModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoCarga from '../components/elements/EstadoCarga';
import { TOAST } from '../constants/toastMessages';

function DetallePersonal() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: personalData, setData: setPersonalData, loading: loadingPersonal, error: errorPersonal } = useFetch<Personal[]>('/data/personal.json');
  const { data: cargosData,   setData: setCargos,        loading: loadingCargos,   error: errorCargos   } = useFetch<AsignacionCargo[]>('/data/asignacionesCargo.json');
  const { data: usuariosData, setData: setUsuarios,      loading: loadingUsuarios, error: errorUsuarios } = useFetch<Usuario[]>('/data/usuarios.json');
  const { data: horariosData, setData: setHorarios,      loading: loadingHorarios, error: errorHorarios } = useFetch<AsignacionHoraria[]>('/data/asignacionesHorarias.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: cursosData,   loading: loadingCursos,   error: errorCursos   } = useFetch<Curso[]>('/data/cursos.json');
  const { data: ciclosData,   loading: loadingCiclos,   error: errorCiclos   } = useFetch<CicloLectivo[]>('/data/ciclosLectivos.json');
  const { data: bloquesData,  loading: loadingBloques,  error: errorBloques  } = useFetch<BloqueHorario[]>('/data/bloquesHorarios.json');
  const { data: licenciasData, loading: loadingLicencias, error: errorLicencias } = useFetch<Licencia[]>('/data/licencias.json');

  const [confirmEliminar, setConfirmEliminar] = useState(false);
  const { mostrarToast } = useToast();

  const {
    modalAbierto, form, errores, erroresCargos, erroresHorarios,
    abrirModalEdicion, cerrarModal,
    handleChange, handleCargoChange, agregarCargo, eliminarCargo,
    handleHorarioChange, agregarHorario, eliminarHorario,
    validarForm,
  } = usePersonalModal();

  const personal  = (personalData ?? []).find(p => p.id === id);
  const cargos    = (cargosData ?? []).filter(c => c.personalId === id).sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));
  const usuario   = (usuariosData ?? []).find(u => u.personalId === id);
  const cargoPrincipal = cargoDeMayorJerarquia(cargos);
  // Profesores y Preceptores se vinculan a cursadas mediante asignaciones horarias.
  const tieneAsignacionHoraria = tieneCargoConAsignacionHoraria(cargos);

  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const cursosLista = cursosData ?? [];
  const ciclos = ciclosData ?? [];
  const bloques = bloquesData ?? [];
  const horarios = (horariosData ?? []).filter(h => h.personalId === id).sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));

  // Una licencia pertenece a la persona a través del cargo (AsignacionCargo) sobre el que se pidió.
  const cargoIds = cargos.map(c => c.id);
  const licencias = (licenciasData ?? []).filter(l => cargoIds.includes(l.asignacionCargoId)).sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));

  const labelCursada = (cursadaId: number): string => {
    const cursada = cursadas.find(c => c.id === cursadaId);
    if (!cursada) return '—';
    const materia = materias.find(m => m.id === cursada.materiaId)?.nombre ?? '—';
    const curso = cursosLista.find(c => c.id === cursada.cursoId);
    const ciclo = ciclos.find(c => c.id === cursada.cicloLectivoId);
    return `${materia} — ${curso ? nombreCurso(curso) : '—'} (${ciclo ? nombreCicloLectivo(ciclo) : '—'})`;
  };

  const labelBloque = (bloqueHorarioId: number): string => {
    const bloque = bloques.find(b => b.id === bloqueHorarioId);
    return bloque ? nombreBloqueHorario(bloque) : '—';
  };

  // La cursada de una asignación horaria surge del bloque horario que ocupa
  // (el bloque horario pertenece a la cursada), no de un campo propio.
  const cursadaDeBloque = (bloqueHorarioId: number): string => {
    const bloque = bloques.find(b => b.id === bloqueHorarioId);
    return bloque ? labelCursada(bloque.cursadaId) : '—';
  };

  const bloqueOpciones = bloques.map(b => ({ id: b.id, label: `${labelCursada(b.cursadaId)} · ${nombreBloqueHorario(b)}` }));

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = () => {
    if (!validarForm() || !personal) return;

    const tipoPrincipal = cargoDeMayorJerarquia(form.cargos.map(c => ({ tipo: c.tipo as AsignacionCargo['tipo'] })))!.tipo;
    const rolAsignado = ROL_POR_CARGO[tipoPrincipal];
    // Las asignaciones horarias solo tienen sentido para Profesor/Preceptor; si esos
    // cargos se sacaron del formulario, no se persisten.
    const tieneHorarioEnForm = tieneCargoConAsignacionHoraria(form.cargos);
    const horariosAPersistir = tieneHorarioEnForm ? form.horarios : [];

    setPersonalData(prev => (prev ?? []).map(p =>
      p.id === personal.id
        ? { ...p, apellido: form.apellido, nombre: form.nombre, email: form.email, dni: Number(form.dni), cuil: form.cuil, telefono: form.telefono }
        : p
    ));

    setCargos(prev => [
      ...(prev ?? []).filter(c => c.personalId !== personal.id),
      ...form.cargos.map((c, idx) => ({
        id: `ac-${personal.id}-${idx}-${Date.now()}`,
        personalId: personal.id,
        tipo: c.tipo as AsignacionCargo['tipo'],
        fechaIni: c.fechaIni,
        fechaFin: c.fechaFin,
      })),
    ]);

    const baseIdHorario = (horariosData ?? []).length > 0 ? Math.max(...(horariosData ?? []).map(h => h.id)) + 1 : 1;
    setHorarios(prev => [
      ...(prev ?? []).filter(h => h.personalId !== personal.id),
      ...horariosAPersistir.map((h, idx) => ({
        id: baseIdHorario + idx,
        personalId: personal.id,
        bloqueHorarioId: Number(h.bloqueHorarioId),
        situacionRevista: h.situacionRevista as AsignacionHoraria['situacionRevista'],
        fechaIni: h.fechaIni,
        fechaFin: h.fechaFin,
      })),
    ]);

    setUsuarios(prev => (prev ?? []).map(u => u.personalId === personal.id ? { ...u, rol: rolAsignado } : u));

    cerrarModal();
    mostrarToast(TOAST.PERSONAL_MODIFICADO);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingPersonal || loadingCargos || loadingUsuarios || loadingHorarios || loadingCursadas || loadingMaterias || loadingCursos || loadingCiclos || loadingBloques || loadingLicencias;
  const conError = errorPersonal   || errorCargos   || errorUsuarios   || errorHorarios   || errorCursadas   || errorMaterias   || errorCursos   || errorCiclos   || errorBloques   || errorLicencias;
  if (cargando || conError) return <EstadoCarga loading={cargando} error={conError} />;

  if (!personal) {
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
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Personal no encontrado</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            No existe una persona con el id {id}.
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
              onClick={() => abrirModalEdicion(personal, cargos, horarios)}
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

        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            {personal.apellido}, {personal.nombre}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            {cargoPrincipal ? cargoPrincipal.tipo : 'Sin cargo asignado'} · Ficha completa del personal
          </p>
        </div>
      </div>

      {/* Datos personales */}
      <SeccionInfo icono="person" titulo="Datos personales">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <CampoDetalle label="Apellido"          value={personal.apellido} />
          <CampoDetalle label="Nombre"            value={personal.nombre} />
          <CampoDetalle label="DNI"               value={personal.dni} />
          <CampoDetalle label="CUIL"               value={personal.cuil} />
          <CampoDetalle label="Email"             value={personal.email} />
          <CampoDetalle label="Teléfono"          value={personal.telefono} />
          <CampoDetalle label="Fecha de ingreso"  value={formatFecha(personal.fechaIngreso)} />
        </div>
      </SeccionInfo>

      {/* Usuario asociado */}
      <SeccionInfo icono="account_circle" titulo="Usuario asociado">
        {usuario ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <CampoDetalle label="Rol" value={usuario.rol} />
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface-variant">Estado</span>
              <EstadoBadge estado={usuario.activo ? 'Activo' : 'Inactivo'} />
            </div>
          </div>
        ) : (
          <p className="font-body text-body-sm text-on-surface-variant">
            Esta persona no tiene un usuario asociado.
          </p>
        )}
      </SeccionInfo>

      {/* Historial de cargos */}
      <SeccionInfo icono="work_history" titulo={`Historial de cargos (${cargos.length})`}>
        {cargos.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            Esta persona no tiene cargos registrados.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant">
            {cargos.map((cargo, idx) => (
              <div
                key={cargo.id}
                className={`grid grid-cols-1 sm:grid-cols-3 gap-6 ${idx > 0 ? 'pt-6' : ''} ${idx < cargos.length - 1 ? 'pb-6' : ''}`}
              >
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Cargo</span>
                  <span
                    className={`w-fit inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium ${
                      cargo.id === cargoPrincipal?.id ? 'bg-primary text-background' : 'bg-secondary-container text-on-secondary-container'
                    }`}
                  >
                    {cargo.tipo}
                  </span>
                </div>
                <CampoDetalle label="Fecha de inicio"       value={formatFecha(cargo.fechaIni)} />
                <CampoDetalle label="Fecha de fin"          value={formatFecha(cargo.fechaFin) || 'Vigente'} />
              </div>
            ))}
          </div>
        )}
      </SeccionInfo>

      {/* Historial de licencias */}
      <SeccionInfo icono="event_busy" titulo={`Historial de licencias (${licencias.length})`}>
        {licencias.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            Esta persona no tiene licencias registradas.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant">
            {licencias.map((licencia, idx) => (
              <div
                key={licencia.id}
                className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 ${idx > 0 ? 'pt-6' : ''} ${idx < licencias.length - 1 ? 'pb-6' : ''}`}
              >
                <CampoDetalle label="Cargo"            value={cargos.find(c => c.id === licencia.asignacionCargoId)?.tipo ?? '—'} />
                <CampoDetalle label="Motivo"            value={licencia.motivo} />
                <CampoDetalle label="Fecha de inicio"   value={formatFecha(licencia.fechaIni)} />
                <CampoDetalle label="Fecha de fin"      value={formatFecha(licencia.fechaFin)} />
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface-variant">Estado</span>
                  <EstadoBadge estado={licencia.estado} />
                </div>
              </div>
            ))}
          </div>
        )}
      </SeccionInfo>

      {/* Asignaciones horarias — solo para Profesor/Preceptor; se editan desde "Editar" */}
      {tieneAsignacionHoraria && (
        <SeccionInfo icono="calendar_clock" titulo={`Asignaciones Horarias (${horarios.length})`}>
          {horarios.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              Esta persona no tiene asignaciones horarias registradas.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-outline-variant">
              {horarios.map((horario, idx) => (
                <div
                  key={horario.id}
                  className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 ${idx > 0 ? 'pt-6' : ''} ${idx < horarios.length - 1 ? 'pb-6' : ''}`}
                >
                  <CampoDetalle label="Cursada" value={cursadaDeBloque(horario.bloqueHorarioId)} />
                  <CampoDetalle label="Bloque horario" value={labelBloque(horario.bloqueHorarioId)} />
                  <CampoDetalle label="Situación de revista" value={horario.situacionRevista} />
                  <CampoDetalle label="Fecha de inicio" value={formatFecha(horario.fechaIni)} />
                  <CampoDetalle label="Fecha de fin" value={formatFecha(horario.fechaFin) || 'Vigente'} />
                </div>
              ))}
            </div>
          )}
        </SeccionInfo>
      )}

      {/* Modal de edición */}
      {modalAbierto && (
        <PersonalModal
          modoEdicion={true}
          form={form}
          errores={errores}
          erroresCargos={erroresCargos}
          erroresHorarios={erroresHorarios}
          bloqueOpciones={bloqueOpciones}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
          onCargoChange={handleCargoChange}
          onAgregarCargo={agregarCargo}
          onEliminarCargo={eliminarCargo}
          onHorarioChange={handleHorarioChange}
          onAgregarHorario={agregarHorario}
          onEliminarHorario={eliminarHorario}
        />
      )}

      {/* Confirmación de eliminación (baja lógica, en cascada sobre el usuario) */}
      {confirmEliminar && (
        <ConfirmEliminar
          titulo="Eliminar Personal"
          mensaje="¿Estás seguro de que querés eliminar a esta persona? Esta acción no se puede deshacer."
          onConfirmar={() => {
            setPersonalData(prev => (prev ?? []).map(p => p.id === personal.id ? { ...p, activo: false } : p));
            setUsuarios(prev => (prev ?? []).map(u => u.personalId === personal.id ? { ...u, activo: false } : u));
            mostrarToast(TOAST.PERSONAL_ELIMINADO);
            setConfirmEliminar(false);
            navigate(-1);
          }}
          onCancelar={() => setConfirmEliminar(false)}
        />
      )}

    </div>
  );
}

export default DetallePersonal;
