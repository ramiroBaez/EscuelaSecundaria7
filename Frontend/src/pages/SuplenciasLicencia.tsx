import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useSuplenciaModal } from '../hooks/useSuplenciaModal';
import { useToast } from '../hooks/useToast';
import type { Licencia } from '../types/Licencia';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Personal } from '../types/Personal';
import type { Usuario } from '../types/Usuario';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import { nombreCurso, type Curso } from '../types/Curso';
import { nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import { nombreBloqueHorario, type BloqueHorario } from '../types/BloqueHorario';
import { ROL_POR_CARGO } from '../constants/cargoJerarquia';
import { formatFecha } from '../constants/fechas';
import SuplenciaModal from '../components/modals/SuplenciaModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoCarga from '../components/elements/EstadoCarga';
import { TOAST } from '../constants/toastMessages';

function SuplenciasLicencia() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: licenciasData, loading: loadingLicencias, error: errorLicencias } = useFetch<Licencia[]>('/data/licencias.json');
  const { data: personalData, setData: setPersonal, loading: loadingPersonal, error: errorPersonal } = useFetch<Personal[]>('/data/personal.json');
  const { setData: setUsuarios, loading: loadingUsuarios, error: errorUsuarios } = useFetch<Usuario[]>('/data/usuarios.json');
  const { data: horariosData, setData: setHorarios, loading: loadingHorarios, error: errorHorarios } = useFetch<AsignacionHoraria[]>('/data/asignacionesHorarias.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useFetch<CicloLectivo[]>('/data/ciclosLectivos.json');
  const { data: bloquesData, loading: loadingBloques, error: errorBloques } = useFetch<BloqueHorario[]>('/data/bloquesHorarios.json');

  const personal = personalData ?? [];
  const horarios = horariosData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const cursosLista = cursosData ?? [];
  const ciclos = ciclosData ?? [];
  const bloques = bloquesData ?? [];

  const licencia = (licenciasData ?? []).find(l => String(l.id) === id);
  // La asignación cubierta por la licencia (la del titular que está de licencia).
  const asignacionCubierta = licencia ? horarios.find(h => h.id === licencia.asignacionHorariaId) : undefined;
  const personalEnLicencia = asignacionCubierta ? personal.find(p => p.id === asignacionCubierta.personalId) : undefined;

  const nombrePersonal = (personalId: string): string => {
    const p = personal.find(p => p.id === personalId);
    return p ? `${p.apellido}, ${p.nombre}` : '—';
  };

  // La asignación cubierta puede ocupar varios bloques (ej. un Directivo con un horario
  // distinto cada día); se listan todos, uno por bloque.
  const lineasAsignacionCubierta = (asignacion?: AsignacionHoraria): string[] => {
    if (!asignacion) return ['—'];
    return asignacion.bloqueHorarioIds.map(bloqueHorarioId => {
      const bloque = bloques.find(b => b.id === bloqueHorarioId);
      if (!bloque) return '—';
      if (bloque.cursadaId === undefined) return nombreBloqueHorario(bloque);
      const cursada = cursadas.find(c => c.id === bloque.cursadaId);
      const materia = cursada ? materias.find(m => m.id === cursada.materiaId)?.nombre ?? '—' : '—';
      const curso = cursada ? cursosLista.find(c => c.id === cursada.cursoId) : undefined;
      const ciclo = cursada ? ciclos.find(c => c.id === cursada.cicloLectivoId) : undefined;
      return `${materia} ${curso ? nombreCurso(curso) : '—'} · ${nombreBloqueHorario(bloque)}${ciclo ? ` (${nombreCicloLectivo(ciclo)})` : ''}`;
    });
  };

  const datosAsignacionLineas = lineasAsignacionCubierta(asignacionCubierta);
  const datosAsignacion = datosAsignacionLineas.join(' · ');

  // El suplente no puede ser la misma persona que está de licencia. Puede elegirse cualquier
  // personal activo, tenga o no ya asignado ese tipo de cargo (ver handleGuardar: si no lo
  // tiene, se le crea la asignación horaria correspondiente además de la suplencia).
  const personalSuplenteOpciones = personal
    .filter(p => p.activo && p.id !== personalEnLicencia?.id)
    .map(p => ({ id: p.id, label: `${p.apellido}, ${p.nombre}` }));

  // Las suplencias son otras AsignacionHoraria que referencian (cubren) la asignación titular.
  const suplenciasLicencia = asignacionCubierta
    ? horarios.filter(h => h.asignacionHorariaCubiertaId === asignacionCubierta.id).sort((a, b) => b.fechaIni.localeCompare(a.fechaIni))
    : [];

  const [suplenciaAEliminar, setSuplenciaAEliminar] = useState<number | null>(null);
  const { mostrarToast } = useToast();

  const {
    modalAbierto, modoEdicion, idEditando,
    form, errores,
    modoPersonal, formPersonalNuevo, erroresPersonalNuevo,
    abrirModalNuevo, abrirModalEdicion, cerrarModal,
    handleChange, seleccionarModoPersonal, handleChangePersonalNuevo,
    validarForm,
  } = useSuplenciaModal();

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = () => {
    if (!validarForm(suplenciasLicencia, personal, asignacionCubierta?.tipoCargo, licencia) || !asignacionCubierta) return;

    if (modoEdicion && idEditando !== null) {
      setHorarios(prev =>
        (prev ?? []).map(h =>
          h.id === idEditando
            ? { ...h, personalId: form.personalSuplenteId, fechaIni: form.fechaIni, fechaFin: form.fechaFin }
            : h
        )
      );
      cerrarModal();
      mostrarToast(TOAST.SUPLENCIA_MODIFICADA);
      return;
    }

    // El suplente es un docente nuevo: se lo crea (y su usuario, si el cargo le corresponde uno)
    // antes de registrar la suplencia, reutilizando la misma lógica que "Nuevo personal".
    const personalSuplenteId = modoPersonal === 'nuevo'
      ? `per-${(personalData ?? []).length + 1}`
      : form.personalSuplenteId;

    if (modoPersonal === 'nuevo') {
      setPersonal(prev => [...(prev ?? []), {
        id: personalSuplenteId,
        apellido: formPersonalNuevo.apellido,
        nombre: formPersonalNuevo.nombre,
        email: formPersonalNuevo.email,
        dni: Number(formPersonalNuevo.dni),
        cuil: formPersonalNuevo.cuil,
        telefono: formPersonalNuevo.telefono,
        activo: true,
        fechaIngreso: new Date().toISOString().slice(0, 10),
      }]);

      const rolAsignado = ROL_POR_CARGO[asignacionCubierta.tipoCargo];
      if (rolAsignado) {
        setUsuarios(prev => [...(prev ?? []), {
          id: `u-${(prev ?? []).length + 1}`,
          personalId: personalSuplenteId,
          rol: rolAsignado,
          activo: true,
          contrasenia: `hash_placeholder_${personalSuplenteId}`,
        }]);
      }
    }

    // Toda suplencia es en sí misma una nueva AsignacionHoraria: mismo tipo de cargo y mismo
    // bloque horario que la asignación cubierta, con sus propias fechas de inicio y fin.
    const nuevoId = (horariosData ?? []).length > 0 ? Math.max(...(horariosData ?? []).map(h => h.id)) + 1 : 1;

    setHorarios(prev => [
      ...(prev ?? []),
      {
        id: nuevoId,
        personalId: personalSuplenteId,
        bloqueHorarioIds: asignacionCubierta.bloqueHorarioIds,
        tipoCargo: asignacionCubierta.tipoCargo,
        situacionRevista: 'Suplente',
        fechaIni: form.fechaIni,
        fechaFin: form.fechaFin,
        asignacionHorariaCubiertaId: asignacionCubierta.id,
      },
    ]);
    cerrarModal();
    mostrarToast(TOAST.SUPLENCIA_CREADA);
  };

  // ── Eliminar ─────────────────────────────────────────────────────────────

  const handleEliminar = () => {
    if (suplenciaAEliminar === null) return;
    setHorarios(prev => (prev ?? []).filter(h => h.id !== suplenciaAEliminar));
    setSuplenciaAEliminar(null);
    mostrarToast(TOAST.SUPLENCIA_ELIMINADA);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingLicencias || loadingPersonal || loadingUsuarios || loadingHorarios || loadingCursadas
    || loadingMaterias || loadingCursos || loadingCiclos || loadingBloques;
  const error = errorLicencias || errorPersonal || errorUsuarios || errorHorarios || errorCursadas
    || errorMaterias || errorCursos || errorCiclos || errorBloques;
  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  if (!licencia) {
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
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Licencia no encontrada</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            No existe una licencia con el id {id}.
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
        <button
          onClick={() => navigate(-1)}
          className="cursor-pointer self-start flex items-center gap-xs px-3 py-1.5 text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150"
        >
          <span className="material-symbols-outlined text-[1.25rem]">arrow_back</span>
          Volver
        </button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-headline text-headline-md font-bold text-on-surface">
              Suplencias — Licencia de {personalEnLicencia ? nombrePersonal(personalEnLicencia.id) : '—'}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              {licencia.motivo} · {formatFecha(licencia.fechaIni)} a {formatFecha(licencia.fechaFin)}
            </p>
            <p className="font-body text-xs text-on-surface-variant mt-1">
              Cubre: {datosAsignacion}
            </p>
          </div>
          <button
            onClick={abrirModalNuevo}
            disabled={!asignacionCubierta}
            title={!asignacionCubierta ? 'No se encontró la asignación horaria de esta licencia' : undefined}
            className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:opacity-50"
          >
            <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
            Nueva Suplencia
          </button>
        </div>
      </div>

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {suplenciasLicencia.length} {suplenciasLicencia.length === 1 ? 'suplencia' : 'suplencias'} en total
      </p>

      {/* Listado */}
      {suplenciasLicencia.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Todavía no hay suplencias registradas para esta licencia.
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Docente suplente</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Fecha de inicio</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Fecha de fin</th>
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {suplenciasLicencia.map(suplencia => (
                  <tr key={suplencia.id} className="hover:bg-surface-container-high transition-colors duration-150">
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{nombrePersonal(suplencia.personalId)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{formatFecha(suplencia.fechaIni)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{formatFecha(suplencia.fechaFin)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-xs">
                        <button
                          onClick={() => abrirModalEdicion(suplencia)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title="Editar"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                        </button>
                        <button
                          onClick={() => setSuplenciaAEliminar(suplencia.id)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                          title="Eliminar"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {suplenciasLicencia.length} {suplenciasLicencia.length === 1 ? 'suplencia' : 'suplencias'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {suplenciasLicencia.map(suplencia => (
              <div
                key={suplencia.id}
                className="bg-background rounded-xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <p className="font-body text-body-sm text-on-surface font-medium">{nombrePersonal(suplencia.personalId)}</p>
                  <div className="flex items-center gap-xs flex-wrap shrink-0">
                    <button
                      onClick={() => abrirModalEdicion(suplencia)}
                      className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                      title="Editar"
                    >
                      <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                    </button>
                    <button
                      onClick={() => setSuplenciaAEliminar(suplencia.id)}
                      className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                      title="Eliminar"
                    >
                      <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                  <span>{formatFecha(suplencia.fechaIni)} – {formatFecha(suplencia.fechaFin)}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Modal nuevo / edición */}
      {modalAbierto && (
        <SuplenciaModal
          modoEdicion={modoEdicion}
          form={form}
          errores={errores}
          asignacionCubiertaLineas={datosAsignacionLineas}
          tipoCargoCubierto={asignacionCubierta?.tipoCargo}
          personalSuplenteOpciones={personalSuplenteOpciones}
          modoPersonal={modoPersonal}
          formPersonalNuevo={formPersonalNuevo}
          erroresPersonalNuevo={erroresPersonalNuevo}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
          onSeleccionarModoPersonal={seleccionarModoPersonal}
          onChangePersonalNuevo={handleChangePersonalNuevo}
        />
      )}

      {/* Modal confirmación de eliminación */}
      {suplenciaAEliminar !== null && (
        <ConfirmEliminar
          titulo="Eliminar Suplencia"
          mensaje="¿Estás seguro de que querés eliminar esta suplencia? Esta acción no se puede deshacer."
          onConfirmar={handleEliminar}
          onCancelar={() => setSuplenciaAEliminar(null)}
        />
      )}

    </div>
  );
}

export default SuplenciasLicencia;
