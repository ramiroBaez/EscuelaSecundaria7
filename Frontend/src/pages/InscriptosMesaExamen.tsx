import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useInscripcionMesaModal } from '../hooks/useInscripcionMesaModal';
import { useToast } from '../hooks/useToast';
import { apiFetch, ApiError } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { PERMISOS } from '../constants/permisos';
import type { MesasDeExamen } from '../types/MesasDeExamen';
import type { InscripcionMesa } from '../types/InscripcionMesa';
import type { Materia } from '../types/Materia';
import type { Personal } from '../types/Personal';
import type { Estudiante } from '../types/Estudiante';
import { cicloLectivoActual, type CicloLectivo } from '../types/CicloLectivo';
import InscripcionMesaModal from '../components/modals/InscripcionMesaModal';
import { BotonExportar } from '../components/elements/BotonExportar';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoCarga from '../components/elements/EstadoCarga';
import { TOAST } from '../constants/toastMessages';
import { formatFecha, hoyISO } from '../constants/fechas';
import CicloEnVista from '../components/elements/CicloEnVista';

import TarjetaMobile from '../components/elements/TarjetaMobile';
function InscriptosMesaExamen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: mesasData, loading: loadingMesas, error: errorMesas } = useApiFetch<MesasDeExamen[]>('/mesas-examen');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');
  const { data: personalData, loading: loadingPersonal, error: errorPersonal } = useApiFetch<Personal[]>('/personal');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useApiFetch<Estudiante[]>('/estudiantes');
  const { data: inscripcionesData, setData: setInscripciones, loading: loadingInscripciones, error: errorInscripciones } = useApiFetch<InscripcionMesa[]>('/inscripciones-mesa');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');

  const mesas = mesasData ?? [];
  const materias = materiasData ?? [];
  const personal = personalData ?? [];
  const estudiantes = estudiantesData ?? [];
  const inscripciones = inscripcionesData ?? [];
  const ciclos = ciclosData ?? [];

  const mesa = mesas.find(m => String(m.id) === id);
  const inscriptosMesa = inscripciones.filter(i => mesa !== undefined && i.mesaId === mesa.id);

  // Si la mesa pertenece a un ciclo lectivo que no es el actual (por fecha),
  // es historial: no se puede inscribir, cargar nota ni eliminar inscripciones.
  const esCicloActualEfectivo = mesa !== undefined && mesa.cicloLectivoId === cicloLectivoActual(ciclos)?.id;
  const cicloDeLaMesa = ciclos.find(c => c.id === mesa?.cicloLectivoId);

  const egresados = estudiantes.filter(e => e.activo && e.estado === 'Egresado');
  const egresadosDisponibles = egresados.filter(e => !inscriptosMesa.some(i => i.estudianteDni === e.dni));

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const nombreDocente = (personalId: number) => {
    const p = personal.find(p => p.id === personalId);
    return p ? `${p.apellido}, ${p.nombre}` : '—';
  };
  const estudianteDe = (dni: number) => estudiantes.find(e => e.dni === dni);

  const [inscripcionAEliminar, setInscripcionAEliminar] = useState<number | null>(null);
  const { mostrarToast, mostrarError } = useToast();
  const { tienePermiso } = useAuth();
  const puedeCrear = tienePermiso(PERMISOS.INSCRIPCIONES_MESA.crear);
  const puedeEditar = tienePermiso(PERMISOS.INSCRIPCIONES_MESA.editar);
  const puedeEliminar = tienePermiso(PERMISOS.INSCRIPCIONES_MESA.eliminar);

  const {
    modalAbierto, modoEdicion, idEditando,
    form, errores,
    abrirModalNuevo, abrirModalEdicion, cerrarModal,
    handleChange, handleToggleAsistio, validarForm,
  } = useInscripcionMesaModal();

  const inscripcionEditando = inscriptosMesa.find(i => i.id === idEditando);
  const estudianteActual = inscripcionEditando ? estudianteDe(inscripcionEditando.estudianteDni) : undefined;

  // ── Guardar ───────────────────────────────────────────────────────────────

  const handleGuardar = async () => {
    if (!validarForm() || !mesa || !esCicloActualEfectivo) return;

    try {
      if (modoEdicion && idEditando !== null) {
        const actualizada = await apiFetch<InscripcionMesa>(`/inscripciones-mesa/${idEditando}`, {
          method: 'PUT',
          // Sin asistencia no hay nota: se manda null (el back rechaza una nota si no asistió).
          body: JSON.stringify({ nota: form.asistio && form.nota !== '' ? Number(form.nota) : null, asistio: form.asistio }),
        });
        setInscripciones(prev => (prev ?? []).map(i => i.id === idEditando
          ? { ...actualizada, mesa: i.mesa, estudiante: i.estudiante }
          : i
        ));
        cerrarModal();
        mostrarToast(TOAST.INSCRIPCION_MESA_MODIFICADA);
      } else {
        const estudianteElegido = estudiantes.find(e => e.dni === Number(form.estudianteDni))!;
        const creada = await apiFetch<InscripcionMesa>('/inscripciones-mesa', {
          method: 'POST',
          body: JSON.stringify({
            mesaId: mesa.id,
            estudianteDni: Number(form.estudianteDni),
            fechaInscripcion: hoyISO(),
            asistio: false,
          }),
        });
        setInscripciones(prev => [...(prev ?? []), { ...creada, mesa, estudiante: estudianteElegido }]);
        cerrarModal();
        mostrarToast(TOAST.INSCRIPCION_MESA_CREADA);
      }
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar la inscripción.');
    }
  };

  // ── Eliminar ─────────────────────────────────────────────────────────────

  const handleEliminar = async () => {
    if (inscripcionAEliminar === null || !esCicloActualEfectivo) return;
    try {
      await apiFetch(`/inscripciones-mesa/${inscripcionAEliminar}`, { method: 'DELETE' });
      setInscripciones(prev => (prev ?? []).filter(i => i.id !== inscripcionAEliminar));
      mostrarToast(TOAST.INSCRIPCION_MESA_ELIMINADA);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo eliminar la inscripción.');
    } finally {
      setInscripcionAEliminar(null);
    }
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const loading = loadingMesas || loadingMaterias || loadingPersonal || loadingEstudiantes || loadingInscripciones || loadingCiclos;
  const error   = errorMesas   || errorMaterias   || errorPersonal   || errorEstudiantes   || errorInscripciones   || errorCiclos;
  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  if (!mesa) {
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
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Mesa de examen no encontrada</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            No existe una mesa de examen con el id {id}.
          </p>
        </div>
      </div>
    );
  }

  const cupoLleno = inscriptosMesa.length >= mesa.cupo;
  const mesaVencida = hoyISO() > mesa.fecha;

  // Cantidad de veces que el estudiante se inscribió a una mesa final de esta materia, sin
  // importar el docente o la fecha de esa mesa (incluye esta inscripción).
  const intentosDe = (dni: number): number =>
    inscripciones.filter(i => i.estudianteDni === dni && mesas.find(m => m.id === i.mesaId)?.materiaId === mesa.materiaId).length;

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
              Inscriptos — Mesa de {nombreMateria(mesa.materiaId)}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              {formatFecha(mesa.fecha)} a las {mesa.hora} · Docente a cargo: {nombreDocente(mesa.personalId)}
            </p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-3 shrink-0">
            {cicloDeLaMesa && <CicloEnVista ciclo={cicloDeLaMesa} soloLectura={!esCicloActualEfectivo} />}
            <BotonExportar ruta="/exportaciones/inscriptos-mesa" parametros={{ mesaId: mesa.id }} />
            {puedeCrear && (
              <button
                onClick={abrirModalNuevo}
                disabled={cupoLleno || !esCicloActualEfectivo || mesaVencida}
                title={
                  !esCicloActualEfectivo
                    ? 'No se pueden inscribir egresados en un ciclo lectivo que no es el actual'
                    : mesaVencida
                    ? 'No se pueden inscribir egresados después de la fecha de la mesa'
                    : cupoLleno
                    ? 'El cupo de la mesa está completo'
                    : undefined
                }
                className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:opacity-50"
              >
                <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
                Inscribir Egresado
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {inscriptosMesa.length}/{mesa.cupo} egresados inscriptos
      </p>

      {/* Listado */}
      {inscriptosMesa.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Todavía no hay egresados inscriptos en esta mesa de examen.
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Egresado</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">DNI</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Fecha de inscripción</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Intentos</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Nota</th>
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {inscriptosMesa.map(inscripcion => {
                  const estudiante = estudianteDe(inscripcion.estudianteDni);
                  return (
                    <tr key={inscripcion.id} className="hover:bg-surface-container-high transition-colors duration-150">
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">
                        {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{estudiante ? estudiante.dni : '—'}</td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{formatFecha(inscripcion.fechaInscripcion)}</td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{intentosDe(inscripcion.estudianteDni)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {inscripcion.nota !== null ? (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container ${
                            inscripcion.nota < 4 ? 'bg-secondary-container/50' : ''
                          }`}>
                            {inscripcion.nota}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-surface-variant text-on-surface-variant">
                            Sin calificar
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-xs">
                          <button aria-label="Cargar nota"
                            onClick={() => abrirModalEdicion(inscripcion)}
                            disabled={!esCicloActualEfectivo}
                            title={esCicloActualEfectivo ? 'Cargar nota' : 'No se puede editar: ciclo lectivo histórico'}
                            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
                          >
                            <span className="material-symbols-outlined text-[1.25rem]">note_add</span>
                          </button>
                          {puedeEliminar && (
                          <button aria-label="Eliminar"
                            onClick={() => setInscripcionAEliminar(inscripcion.id)}
                            disabled={!esCicloActualEfectivo || mesaVencida}
                            title={
                              !esCicloActualEfectivo
                                ? 'No se puede eliminar: ciclo lectivo histórico'
                                : mesaVencida
                                ? 'No se puede eliminar la inscripción después de la fecha de la mesa'
                                : 'Eliminar inscripción'
                            }
                            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
                          >
                            <span className="material-symbols-outlined text-[1.25rem]">delete</span>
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
                {inscriptosMesa.length} {inscriptosMesa.length === 1 ? 'inscripto' : 'inscriptos'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {inscriptosMesa.map(inscripcion => {
              const estudiante = estudianteDe(inscripcion.estudianteDni);
              return (
                <TarjetaMobile
                key={inscripcion.id}
                info={
                  <div>
                      <p className="font-body text-body-sm text-on-surface font-medium">
                        {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                      </p>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">DNI {estudiante ? estudiante.dni : '—'}</p>
                    </div>
                }
                acciones={
                  <>
                    {puedeEditar && (
                      <button aria-label="Editar"
                        onClick={() => abrirModalEdicion(inscripcion)}
                        disabled={!esCicloActualEfectivo}
                        title={esCicloActualEfectivo ? 'Cargar nota' : 'No se puede editar: ciclo lectivo histórico'}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                      </button>
                      )}
                      {puedeEliminar && (
                      <button aria-label="Eliminar"
                        onClick={() => setInscripcionAEliminar(inscripcion.id)}
                        disabled={!esCicloActualEfectivo || mesaVencida}
                        title={
                          !esCicloActualEfectivo
                            ? 'No se puede eliminar: ciclo lectivo histórico'
                            : mesaVencida
                            ? 'No se puede eliminar la inscripción después de la fecha de la mesa'
                            : 'Eliminar inscripción'
                        }
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                      </button>
                      )}
                  </>
                }
              >
                  <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                    <span>Inscripto el {formatFecha(inscripcion.fechaInscripcion)}</span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-surface-variant text-on-surface-variant">
                      Intentos: {intentosDe(inscripcion.estudianteDni)}
                    </span>
                    {inscripcion.nota !== null ? (
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container ${
                        inscripcion.nota < 4 ? 'opacity-50' : ''
                      }`}>
                        Nota: {inscripcion.nota}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-surface-variant text-on-surface-variant">
                        Sin calificar
                      </span>
                    )}
                  </div>
                
              </TarjetaMobile>
              );
            })}
          </div>
        </>
      )}

      {/* Modal nuevo / edición */}
      {modalAbierto && (
        <InscripcionMesaModal
          modoEdicion={modoEdicion}
          form={form}
          errores={errores}
          egresadosDisponibles={egresadosDisponibles}
          estudianteActual={estudianteActual}
          onClose={cerrarModal}
          onGuardar={handleGuardar}
          onChange={handleChange}
          onToggleAsistio={handleToggleAsistio}
        />
      )}

      {/* Modal confirmación de eliminación */}
      {inscripcionAEliminar !== null && (
        <ConfirmEliminar
          titulo="Eliminar Inscripción"
          mensaje="¿Estás seguro de que querés eliminar esta inscripción a la mesa de examen? Esta acción no se puede deshacer."
          onConfirmar={handleEliminar}
          onCancelar={() => setInscripcionAEliminar(null)}
        />
      )}

    </div>
  );
}

export default InscriptosMesaExamen;
