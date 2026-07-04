import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useSuplenciaModal } from '../hooks/useSuplenciaModal';
import { useToast } from '../hooks/useToast';
import type { Licencia } from '../types/Licencia';
import type { Suplencia } from '../types/Suplencia';
import type { AsignacionCargo } from '../types/AsignacionCargo';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Personal } from '../types/Personal';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import { nombreCurso, type Curso } from '../types/Curso';
import { nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import { nombreBloqueHorario, type BloqueHorario } from '../types/BloqueHorario';
import { formatFecha } from '../constants/fechas';
import SuplenciaModal from '../components/modals/SuplenciaModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoCarga from '../components/elements/EstadoCarga';
import { TOAST } from '../constants/toastMessages';

function SuplenciasLicencia() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: licenciasData, loading: loadingLicencias, error: errorLicencias } = useFetch<Licencia[]>('/data/licencias.json');
  const { data: cargosData, loading: loadingCargos, error: errorCargos } = useFetch<AsignacionCargo[]>('/data/asignacionesCargo.json');
  const { data: personalData, loading: loadingPersonal, error: errorPersonal } = useFetch<Personal[]>('/data/personal.json');
  const { data: horariosData, loading: loadingHorarios, error: errorHorarios } = useFetch<AsignacionHoraria[]>('/data/asignacionesHorarias.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useFetch<CicloLectivo[]>('/data/ciclosLectivos.json');
  const { data: bloquesData, loading: loadingBloques, error: errorBloques } = useFetch<BloqueHorario[]>('/data/bloquesHorarios.json');
  const { data: suplenciasData, setData: setSuplencias, loading: loadingSuplencias, error: errorSuplencias } = useFetch<Suplencia[]>('/data/suplencias.json');

  const cargos = cargosData ?? [];
  const personal = personalData ?? [];
  const horarios = horariosData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const cursosLista = cursosData ?? [];
  const ciclos = ciclosData ?? [];
  const bloques = bloquesData ?? [];
  const suplencias = suplenciasData ?? [];

  const licencia = (licenciasData ?? []).find(l => String(l.id) === id);
  const cargo = licencia ? cargos.find(c => c.id === licencia.asignacionCargoId) : undefined;
  const personalEnLicencia = cargo ? personal.find(p => p.id === cargo.personalId) : undefined;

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

  const labelAsignacionHoraria = (asignacionHorariaId: number): string => {
    const asignacion = horarios.find(h => h.id === asignacionHorariaId);
    if (!asignacion) return '—';
    const bloque = bloques.find(b => b.id === asignacion.bloqueHorarioId);
    return bloque ? `${labelCursada(bloque.cursadaId)} · ${labelBloque(asignacion.bloqueHorarioId)}` : '—';
  };

  // Para el listado de suplencias: línea principal "Materia Curso · Bloque Horario" y,
  // debajo, el ciclo lectivo como leyenda secundaria.
  const datosAsignacionHorariaCubierta = (asignacionHorariaId: number): { principal: string; ciclo: string } => {
    const asignacion = horarios.find(h => h.id === asignacionHorariaId);
    const bloque = asignacion ? bloques.find(b => b.id === asignacion.bloqueHorarioId) : undefined;
    const cursada = bloque ? cursadas.find(c => c.id === bloque.cursadaId) : undefined;
    if (!bloque || !cursada) return { principal: '—', ciclo: '' };

    const materia = materias.find(m => m.id === cursada.materiaId)?.nombre ?? '—';
    const curso = cursosLista.find(c => c.id === cursada.cursoId);
    const ciclo = ciclos.find(c => c.id === cursada.cicloLectivoId);

    return {
      principal: `${materia} ${curso ? nombreCurso(curso) : '—'} · ${nombreBloqueHorario(bloque)}`,
      ciclo: ciclo ? nombreCicloLectivo(ciclo) : '—',
    };
  };

  const nombrePersonal = (personalId: string): string => {
    const p = personal.find(p => p.id === personalId);
    return p ? `${p.apellido}, ${p.nombre}` : '—';
  };

  // Solo se pueden cubrir asignaciones horarias de la persona que está de licencia.
  const asignacionHorariaOpciones = personalEnLicencia
    ? horarios.filter(h => h.personalId === personalEnLicencia.id).map(h => ({ id: h.id, label: labelAsignacionHoraria(h.id) }))
    : [];

  // El suplente no puede ser la misma persona que está de licencia.
  const personalSuplenteOpciones = personal
    .filter(p => p.activo && p.id !== personalEnLicencia?.id)
    .map(p => ({ id: p.id, label: `${p.apellido}, ${p.nombre}` }));

  const suplenciasLicencia = suplencias.filter(s => licencia !== undefined && s.licenciaId === licencia.id)
    .sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));

  const [suplenciaAEliminar, setSuplenciaAEliminar] = useState<number | null>(null);
  const { mostrarToast } = useToast();

  const {
    modalAbierto, modoEdicion, idEditando,
    form, errores,
    abrirModalNuevo, abrirModalEdicion, cerrarModal,
    handleChange, validarForm,
  } = useSuplenciaModal();

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = () => {
    if (!validarForm(suplencias) || !licencia) return;

    if (modoEdicion && idEditando !== null) {
      setSuplencias(prev =>
        (prev ?? []).map(s =>
          s.id === idEditando
            ? { ...s, asignacionHorariaId: Number(form.asignacionHorariaId), personalSuplenteId: form.personalSuplenteId, fechaIni: form.fechaIni, fechaFin: form.fechaFin }
            : s
        )
      );
      cerrarModal();
      mostrarToast(TOAST.SUPLENCIA_MODIFICADA);
    } else {
      const nuevoId = (suplenciasData ?? []).length > 0 ? Math.max(...(suplenciasData ?? []).map(s => s.id)) + 1 : 1;
      setSuplencias(prev => [
        ...(prev ?? []),
        {
          id: nuevoId,
          licenciaId: licencia.id,
          asignacionHorariaId: Number(form.asignacionHorariaId),
          personalSuplenteId: form.personalSuplenteId,
          fechaIni: form.fechaIni,
          fechaFin: form.fechaFin,
        },
      ]);
      cerrarModal();
      mostrarToast(TOAST.SUPLENCIA_CREADA);
    }
  };

  // ── Eliminar ─────────────────────────────────────────────────────────────

  const handleEliminar = () => {
    if (suplenciaAEliminar === null) return;
    setSuplencias(prev => (prev ?? []).filter(s => s.id !== suplenciaAEliminar));
    setSuplenciaAEliminar(null);
    mostrarToast(TOAST.SUPLENCIA_ELIMINADA);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingLicencias || loadingCargos || loadingPersonal || loadingHorarios || loadingCursadas
    || loadingMaterias || loadingCursos || loadingCiclos || loadingBloques || loadingSuplencias;
  const error = errorLicencias || errorCargos || errorPersonal || errorHorarios || errorCursadas
    || errorMaterias || errorCursos || errorCiclos || errorBloques || errorSuplencias;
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
          </div>
          <button
            onClick={abrirModalNuevo}
            disabled={asignacionHorariaOpciones.length === 0}
            title={asignacionHorariaOpciones.length === 0 ? 'Esta persona no tiene asignaciones horarias para cubrir' : undefined}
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
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Asignación horaria cubierta</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Docente suplente</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Fecha de inicio</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Fecha de fin</th>
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {suplenciasLicencia.map(suplencia => {
                  const datosAsignacion = datosAsignacionHorariaCubierta(suplencia.asignacionHorariaId);
                  return (
                  <tr key={suplencia.id} className="hover:bg-surface-container-high transition-colors duration-150">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-body text-body-sm text-on-surface font-medium">{datosAsignacion.principal}</p>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">{datosAsignacion.ciclo}</p>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{nombrePersonal(suplencia.personalSuplenteId)}</td>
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
                  );
                })}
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
            {suplenciasLicencia.map(suplencia => {
              const datosAsignacion = datosAsignacionHorariaCubierta(suplencia.asignacionHorariaId);
              return (
              <div
                key={suplencia.id}
                className="bg-background rounded-xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p className="font-body text-body-sm text-on-surface font-medium">{nombrePersonal(suplencia.personalSuplenteId)}</p>
                    <p className="font-body text-xs text-on-surface-variant mt-0.5">{datosAsignacion.principal}</p>
                    <p className="font-body text-xs text-on-surface-variant/70 mt-0.5">{datosAsignacion.ciclo}</p>
                  </div>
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
              );
            })}
          </div>
        </>
      )}

      {/* Modal nuevo / edición */}
      {modalAbierto && (
        <SuplenciaModal
          modoEdicion={modoEdicion}
          form={form}
          errores={errores}
          asignacionHorariaOpciones={asignacionHorariaOpciones}
          personalSuplenteOpciones={personalSuplenteOpciones}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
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
