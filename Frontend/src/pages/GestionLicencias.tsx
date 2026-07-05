import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useLicenciaModal } from '../hooks/useLicenciaModal';
import { useToast } from '../hooks/useToast';
import type { Licencia } from '../types/Licencia';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Personal } from '../types/Personal';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import { nombreCurso, type Curso } from '../types/Curso';
import { nombreBloqueHorario, type BloqueHorario } from '../types/BloqueHorario';
import { formatFecha } from '../constants/fechas';
import LicenciaModal from '../components/modals/LicenciaModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstadoCarga from '../components/elements/EstadoCarga';
import { TOAST } from '../constants/toastMessages';

function GestionLicencias() {
  const navigate = useNavigate();
  const { data: licenciasData, setData: setLicencias, loading: loadingLicencias, error: errorLicencias } = useFetch<Licencia[]>('/data/licencias.json');
  const { data: horariosData, setData: setHorarios, loading: loadingHorarios, error: errorHorarios } = useFetch<AsignacionHoraria[]>('/data/asignacionesHorarias.json');
  const { data: personalData, loading: loadingPersonal, error: errorPersonal } = useFetch<Personal[]>('/data/personal.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: cursosData,   loading: loadingCursos,   error: errorCursos   } = useFetch<Curso[]>('/data/cursos.json');
  const { data: bloquesData,  loading: loadingBloques,  error: errorBloques  } = useFetch<BloqueHorario[]>('/data/bloquesHorarios.json');

  const horarios = horariosData ?? [];
  const personal = personalData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const cursosLista = cursosData ?? [];
  const bloques = bloquesData ?? [];
  // La licencia más reciente va primero.
  const licencias = [...(licenciasData ?? [])].sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));

  const nombrePersonalDeAsignacion = (asignacionHorariaId: number): string => {
    const asignacion = horarios.find(h => h.id === asignacionHorariaId);
    const p = asignacion ? personal.find(p => p.id === asignacion.personalId) : undefined;
    return p ? `${p.apellido}, ${p.nombre}` : '—';
  };

  const tipoDeAsignacion = (asignacionHorariaId: number): string =>
    horarios.find(h => h.id === asignacionHorariaId)?.tipoCargo ?? '—';

  // Un bloque sin cursada es propio de un cargo no docente (ej. Directivo con un horario
  // distinto cada día); se muestra directamente por día y horario, sin cursada asociada.
  const labelBloque = (bloqueHorarioId: number): string => {
    const bloque = bloques.find(b => b.id === bloqueHorarioId);
    if (!bloque) return '—';
    if (bloque.cursadaId === undefined) return nombreBloqueHorario(bloque);
    const cursada = cursadas.find(c => c.id === bloque.cursadaId);
    const materia = cursada ? materias.find(m => m.id === cursada.materiaId)?.nombre ?? '—' : '—';
    const curso = cursada ? cursosLista.find(c => c.id === cursada.cursoId) : undefined;
    return `${materia} ${curso ? nombreCurso(curso) : '—'} · ${nombreBloqueHorario(bloque)}`;
  };

  // Bloques horarios que abarca la asignación cubierta por la licencia, uno por línea.
  const bloquesDeAsignacion = (asignacionHorariaId: number): string[] => {
    const asignacion = horarios.find(h => h.id === asignacionHorariaId);
    if (!asignacion) return ['—'];
    return asignacion.bloqueHorarioIds.map(labelBloque);
  };

  // Los bloques horarios solo se muestran para docentes (Profesor): los no docentes
  // suelen tener muchos bloques (ej. un Directivo con horario distinto cada día) y
  // alcanza con mostrar su cargo.
  const asignacionOpciones = horarios.map(h => {
    const p = personal.find(p => p.id === h.personalId);
    const nombre = p ? `${p.apellido}, ${p.nombre}` : undefined;
    if (h.tipoCargo === 'Profesor') {
      const bloquesLabel = h.bloqueHorarioIds.map(labelBloque).join(', ');
      return {
        id: h.id,
        label: nombre ? `${nombre} — ${h.tipoCargo} (${bloquesLabel})` : `${h.tipoCargo} (${bloquesLabel})`,
      };
    }
    return {
      id: h.id,
      label: nombre ? `${nombre} — ${h.tipoCargo}` : h.tipoCargo,
    };
  });

  const [licenciaAEliminar, setLicenciaAEliminar] = useState<number | null>(null);
  const { mostrarToast } = useToast();

  const {
    modalAbierto, modoEdicion, idEditando,
    form, errores,
    abrirModalNuevo, abrirModalEdicion, cerrarModal,
    handleChange, validarForm,
  } = useLicenciaModal();

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = () => {
    if (!validarForm()) return;

    if (modoEdicion && idEditando !== null) {
      setLicencias(prev =>
        (prev ?? []).map(l =>
          l.id === idEditando
            ? { ...l, asignacionHorariaId: Number(form.asignacionHorariaId), estado: form.estado as Licencia['estado'], motivo: form.motivo, fechaIni: form.fechaIni, fechaFin: form.fechaFin }
            : l
        )
      );
      cerrarModal();
      mostrarToast(TOAST.LICENCIA_MODIFICADA);
    } else {
      const nuevoId = (licenciasData ?? []).length > 0 ? Math.max(...(licenciasData ?? []).map(l => l.id)) + 1 : 1;
      setLicencias(prev => [
        ...(prev ?? []),
        {
          id: nuevoId,
          asignacionHorariaId: Number(form.asignacionHorariaId),
          estado: form.estado as Licencia['estado'],
          motivo: form.motivo,
          fechaIni: form.fechaIni,
          fechaFin: form.fechaFin,
        },
      ]);
      cerrarModal();
      mostrarToast(TOAST.LICENCIA_CREADA);
    }
  };

  // ── Eliminar (también elimina las suplencias asociadas: asignaciones horarias que la cubrían) ──

  const handleEliminar = () => {
    if (licenciaAEliminar === null) return;
    const licencia = (licenciasData ?? []).find(l => l.id === licenciaAEliminar);
    setLicencias(prev => (prev ?? []).filter(l => l.id !== licenciaAEliminar));
    if (licencia) {
      setHorarios(prev => (prev ?? []).filter(h => h.asignacionHorariaCubiertaId !== licencia.asignacionHorariaId));
    }
    setLicenciaAEliminar(null);
    mostrarToast(TOAST.LICENCIA_ELIMINADA);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingLicencias || loadingHorarios || loadingPersonal || loadingCursadas || loadingMaterias || loadingCursos || loadingBloques;
  const error   = errorLicencias   || errorHorarios   || errorPersonal   || errorCursadas   || errorMaterias   || errorCursos   || errorBloques;
  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            Gestión de Licencias
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Registro y seguimiento de licencias del personal.
          </p>
        </div>
        <button
          onClick={abrirModalNuevo}
          className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
        >
          <span className="material-symbols-outlined text-[1.25rem]">add</span>
          Nueva Licencia
        </button>
      </div>

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {licencias.length} {licencias.length === 1 ? 'licencia' : 'licencias'} en total
      </p>

      {/* Listado */}
      {licencias.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          No hay licencias registradas.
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
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Cargo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Bloques horarios</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Fecha de inicio</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Fecha de fin</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  <th className="w-28 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {licencias.map(licencia => {
                  const atenuada = licencia.estado === 'Finalizada';
                  return (
                  <tr key={licencia.id} className={`hover:bg-surface-container-high transition-opacity duration-150 ${atenuada ? 'opacity-40' : ''}`}>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{nombrePersonalDeAsignacion(licencia.asignacionHorariaId)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{tipoDeAsignacion(licencia.asignacionHorariaId)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface">
                      <div className="flex flex-col gap-0.5">
                        {bloquesDeAsignacion(licencia.asignacionHorariaId).map((linea, i) => (
                          <span key={i} className="whitespace-nowrap">{linea}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{formatFecha(licencia.fechaIni)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{formatFecha(licencia.fechaFin)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <EstadoBadge estado={licencia.estado} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-xs">
                        <button
                          onClick={() => navigate(`/recursos-humanos/licencias/${licencia.id}/suplencias`)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title="Ver suplencias"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                        </button>
                        <button
                          onClick={() => abrirModalEdicion(licencia)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title="Editar"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                        </button>
                        <button
                          onClick={() => setLicenciaAEliminar(licencia.id)}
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
                {licencias.length} {licencias.length === 1 ? 'licencia' : 'licencias'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {licencias.map(licencia => {
              const atenuada = licencia.estado === 'Finalizada';
              return (
              <div
                key={licencia.id}
                className={`bg-background rounded-xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 p-4 flex flex-col gap-3 ${atenuada ? 'opacity-40' : ''}`}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p className="font-body text-body-sm text-on-surface font-medium">{nombrePersonalDeAsignacion(licencia.asignacionHorariaId)}</p>
                    <p className="font-body text-xs text-on-surface-variant mt-0.5">{tipoDeAsignacion(licencia.asignacionHorariaId)}</p>
                  </div>
                  <EstadoBadge estado={licencia.estado} />
                </div>
                <div className="flex flex-col gap-0.5">
                  {bloquesDeAsignacion(licencia.asignacionHorariaId).map((linea, i) => (
                    <span key={i} className="font-body text-xs text-on-surface">{linea}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                  <span>{formatFecha(licencia.fechaIni)} – {formatFecha(licencia.fechaFin)}</span>
                  <div className="flex items-center gap-xs flex-wrap shrink-0">
                    <button
                      onClick={() => navigate(`/recursos-humanos/licencias/${licencia.id}/suplencias`)}
                      className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                      title="Ver suplencias"
                    >
                      <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                    </button>
                    <button
                      onClick={() => abrirModalEdicion(licencia)}
                      className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                      title="Editar"
                    >
                      <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                    </button>
                    <button
                      onClick={() => setLicenciaAEliminar(licencia.id)}
                      className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                      title="Eliminar"
                    >
                      <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modal nuevo / edición */}
      {modalAbierto && (
        <LicenciaModal
          modoEdicion={modoEdicion}
          form={form}
          errores={errores}
          asignacionOpciones={asignacionOpciones}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
        />
      )}

      {/* Modal confirmación de eliminación */}
      {licenciaAEliminar !== null && (
        <ConfirmEliminar
          titulo="Eliminar Licencia"
          mensaje="¿Estás seguro de que querés eliminar esta licencia? Esta acción no se puede deshacer, y se eliminarán también las suplencias asociadas."
          onConfirmar={handleEliminar}
          onCancelar={() => setLicenciaAEliminar(null)}
        />
      )}

    </div>
  );
}

export default GestionLicencias;
