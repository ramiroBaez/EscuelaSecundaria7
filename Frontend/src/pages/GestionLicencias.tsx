import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useLicenciaModal } from '../hooks/useLicenciaModal';
import { useToast } from '../hooks/useToast';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import { useBusqueda } from '../hooks/useBusqueda';
import { normalizarBusqueda as norm } from '../constants/normalizarTexto';
import type { Licencia } from '../types/Licencia';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Personal } from '../types/Personal';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import { nombreCurso, type Curso } from '../types/Curso';
import { cicloLectivoActual, nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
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
  const { data: ciclosData,   loading: loadingCiclos,   error: errorCiclos   } = useFetch<CicloLectivo[]>('/data/ciclosLectivos.json');

  const horarios = horariosData ?? [];
  const personal = personalData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const cursosLista = cursosData ?? [];
  const bloques = bloquesData ?? [];
  const ciclos = ciclosData ?? [];

  // El ciclo activo de esta sesión (ver CicloLectivoContext).
  const { cicloLectivoActivoId } = useCicloLectivo();
  const cicloActivo = ciclos.find(c => c.id === cicloLectivoActivoId);

  // Si el ciclo que se está viendo no es el ciclo lectivo actual (por fecha), es un ciclo
  // histórico: no se puede crear, editar ni eliminar licencias para no alterar el historial.
  const esCicloActualEfectivo = cicloActivo !== undefined && cicloActivo.id === cicloLectivoActual(ciclos)?.id;

  // Una licencia se contempla en el ciclo lectivo cuya fecha de inicio incluye la de la licencia.
  const licenciaEsDelCiclo = (licencia: Licencia): boolean =>
    cicloActivo !== undefined && licencia.fechaIni >= cicloActivo.fechaIni && licencia.fechaIni <= cicloActivo.fechaFin;

  // La licencia más reciente va primero.
  const licencias = [...(licenciasData ?? [])].filter(licenciaEsDelCiclo).sort((a, b) => b.fechaIni.localeCompare(a.fechaIni));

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

  // Búsqueda por nombre/apellido del personal en licencia o motivo.
  const { busquedaLicencias, setBusquedaLicencias } = useBusqueda();
  const licenciasFiltradas = licencias.filter(licencia =>
    norm(`${nombrePersonalDeAsignacion(licencia.asignacionHorariaId)} ${licencia.motivo}`).includes(norm(busquedaLicencias))
  );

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
    if (!validarForm() || !esCicloActualEfectivo) return;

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
    if (licenciaAEliminar === null || !esCicloActualEfectivo) return;
    const licencia = (licenciasData ?? []).find(l => l.id === licenciaAEliminar);
    setLicencias(prev => (prev ?? []).filter(l => l.id !== licenciaAEliminar));
    if (licencia) {
      setHorarios(prev => (prev ?? []).filter(h => h.asignacionHorariaCubiertaId !== licencia.asignacionHorariaId));
    }
    setLicenciaAEliminar(null);
    mostrarToast(TOAST.LICENCIA_ELIMINADA);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingLicencias || loadingHorarios || loadingPersonal || loadingCursadas || loadingMaterias || loadingCursos || loadingBloques || loadingCiclos;
  const error   = errorLicencias   || errorHorarios   || errorPersonal   || errorCursadas   || errorMaterias   || errorCursos   || errorBloques   || errorCiclos;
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
            {cicloActivo
              ? `Registro y seguimiento de licencias del personal del ciclo lectivo ${nombreCicloLectivo(cicloActivo)}.`
              : 'Registro y seguimiento de licencias del personal.'}
          </p>
        </div>
        <button
          onClick={abrirModalNuevo}
          disabled={!cicloActivo || !esCicloActualEfectivo}
          title={
            !cicloActivo
              ? 'Marcá un ciclo lectivo como activo para crear licencias'
              : !esCicloActualEfectivo
              ? 'No se pueden crear licencias en un ciclo lectivo que no es el actual'
              : undefined
          }
          className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:opacity-50"
        >
          <span className="material-symbols-outlined text-[1.25rem]">add</span>
          Nueva Licencia
        </button>
      </div>

      {/* Aviso de ciclo histórico */}
      {cicloActivo && !esCicloActualEfectivo && (
        <div className="flex items-start gap-2 -mt-4 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container font-body text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[1.25rem] shrink-0">lock</span>
          Estás viendo un ciclo lectivo histórico. No se pueden crear, editar ni eliminar licencias para preservar el historial.
        </div>
      )}

      {/* Buscador */}
      {cicloActivo && (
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
            value={busquedaLicencias}
            onChange={(e) => setBusquedaLicencias(e.target.value)}
            placeholder="Buscar por nombre, apellido o motivo..."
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
      )}

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {busquedaLicencias
          ? `${licenciasFiltradas.length} de ${licencias.length} ${licencias.length === 1 ? 'licencia' : 'licencias'} encontrada${licenciasFiltradas.length !== 1 ? 's' : ''}`
          : `${licencias.length} ${licencias.length === 1 ? 'licencia' : 'licencias'} en total`}
      </p>

      {/* Listado */}
      {!cicloActivo ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Marcá un ciclo lectivo como activo para ver sus licencias.
        </div>
      ) : licencias.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          No hay licencias registradas para el ciclo lectivo {nombreCicloLectivo(cicloActivo)}.
        </div>
      ) : licenciasFiltradas.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          No se encontraron licencias que coincidan con la búsqueda.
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
                {licenciasFiltradas.map(licencia => {
                  return (
                  <tr key={licencia.id} className="hover:bg-surface-container-high transition-colors duration-150">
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
                          disabled={!esCicloActualEfectivo}
                          title={esCicloActualEfectivo ? 'Editar' : 'No se puede editar: ciclo lectivo histórico'}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                        </button>
                        <button
                          onClick={() => setLicenciaAEliminar(licencia.id)}
                          disabled={!esCicloActualEfectivo}
                          title={esCicloActualEfectivo ? 'Eliminar' : 'No se puede eliminar: ciclo lectivo histórico'}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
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
                {licenciasFiltradas.length} {licenciasFiltradas.length === 1 ? 'licencia' : 'licencias'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {licenciasFiltradas.map(licencia => {
              return (
              <div
                key={licencia.id}
                className="bg-background rounded-xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 p-4 flex flex-col gap-3"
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
                      disabled={!esCicloActualEfectivo}
                      title={esCicloActualEfectivo ? 'Editar' : 'No se puede editar: ciclo lectivo histórico'}
                      className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
                    >
                      <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                    </button>
                    <button
                      onClick={() => setLicenciaAEliminar(licencia.id)}
                      disabled={!esCicloActualEfectivo}
                      title={esCicloActualEfectivo ? 'Eliminar' : 'No se puede eliminar: ciclo lectivo histórico'}
                      className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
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
