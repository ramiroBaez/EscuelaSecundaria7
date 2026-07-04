import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import { useBloqueHorarioModal } from '../hooks/useBloqueHorarioModal';
import { useToast } from '../hooks/useToast';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { Aula } from '../types/Aula';
import { cicloLectivoActual, nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import { nombreBloqueHorario, type BloqueHorario } from '../types/BloqueHorario';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import { DIAS_SEMANA_OPCIONES } from '../constants/bloqueHorarioForm';
import { TOAST } from '../constants/toastMessages';
import BloqueHorarioModal from '../components/modals/BloqueHorarioModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoCarga from '../components/elements/EstadoCarga';

function CursadasCurso() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: aulasData, loading: loadingAulas, error: errorAulas } = useFetch<Aula[]>('/data/aulas.json');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useFetch<CicloLectivo[]>('/data/ciclosLectivos.json');
  const { data: bloquesData, setData: setBloques, loading: loadingBloques, error: errorBloques } = useFetch<BloqueHorario[]>('/data/bloquesHorarios.json');
  const { setData: setHorarios, loading: loadingHorarios, error: errorHorarios } = useFetch<AsignacionHoraria[]>('/data/asignacionesHorarias.json');

  const curso = (cursosData ?? []).find(c => String(c.id) === id);
  const materias = materiasData ?? [];
  const aulas = aulasData ?? [];
  const ciclos = ciclosData ?? [];
  const bloques = bloquesData ?? [];

  // El ciclo activo de esta sesión (ver CicloLectivoContext).
  const { cicloLectivoActivoId } = useCicloLectivo();
  const cicloActivo = ciclos.find(c => c.id === cicloLectivoActivoId);
  const esCicloActual = cicloActivo !== undefined && cicloActivo.id === cicloLectivoActual(ciclos)?.id;
  const cursadas = (cursadasData ?? []).filter(c => String(c.cursoId) === id && c.cicloLectivoId === cicloActivo?.id);

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const nombreAula = (aulaId: number) => aulas.find(a => a.id === aulaId)?.nombre ?? '—';
  const nombreAnio = (cicloLectivoId: number) => {
    const ciclo = ciclos.find(c => c.id === cicloLectivoId);
    return ciclo ? nombreCicloLectivo(ciclo) : '—';
  };

  const bloquesDeCursada = (cursadaId: number) =>
    bloques
      .filter(b => b.cursadaId === cursadaId)
      .sort((a, b) => {
        const diffDia = DIAS_SEMANA_OPCIONES.indexOf(a.dia) - DIAS_SEMANA_OPCIONES.indexOf(b.dia);
        return diffDia !== 0 ? diffDia : a.horaIni.localeCompare(b.horaIni);
      });

  const [bloqueAEliminar, setBloqueAEliminar] = useState<number | null>(null);
  const [cursadaIdNuevoBloque, setCursadaIdNuevoBloque] = useState<number | null>(null);
  const { mostrarToast } = useToast();

  const {
    modalAbierto: modalBloqueAbierto, modoEdicion: modoEdicionBloque, idEditando: idEditandoBloque,
    form: formBloque, errores: erroresBloque,
    abrirModalNuevo: abrirModalNuevoBloque, abrirModalEdicion: abrirModalEdicionBloque, cerrarModal: cerrarModalBloque,
    handleChange: handleChangeBloque, validarForm: validarFormBloque,
  } = useBloqueHorarioModal();

  const handleAbrirModalNuevoBloque = (cursadaId: number) => {
    setCursadaIdNuevoBloque(cursadaId);
    abrirModalNuevoBloque();
  };

  // ── Guardar bloque horario ───────────────────────────────────────────────

  const handleGuardarBloque = () => {
    if (!validarFormBloque()) return;

    if (modoEdicionBloque && idEditandoBloque !== null) {
      setBloques(prev =>
        (prev ?? []).map(b =>
          b.id === idEditandoBloque
            ? { ...b, dia: formBloque.dia as BloqueHorario['dia'], horaIni: formBloque.horaIni, horaFin: formBloque.horaFin }
            : b
        )
      );
      cerrarModalBloque();
      mostrarToast(TOAST.BLOQUE_HORARIO_MODIFICADO);
    } else if (cursadaIdNuevoBloque !== null) {
      const nuevoId = (bloquesData ?? []).length > 0 ? Math.max(...(bloquesData ?? []).map(b => b.id)) + 1 : 1;
      setBloques(prev => [
        ...(prev ?? []),
        { id: nuevoId, cursadaId: cursadaIdNuevoBloque, dia: formBloque.dia as BloqueHorario['dia'], horaIni: formBloque.horaIni, horaFin: formBloque.horaFin },
      ]);
      cerrarModalBloque();
      mostrarToast(TOAST.BLOQUE_HORARIO_CREADO);
    }
  };

  // ── Eliminar bloque horario (también elimina las asignaciones horarias asociadas) ──

  const handleEliminarBloque = () => {
    if (bloqueAEliminar === null) return;
    setBloques(prev => (prev ?? []).filter(b => b.id !== bloqueAEliminar));
    setHorarios(prev => (prev ?? []).filter(h => h.bloqueHorarioId !== bloqueAEliminar));
    setBloqueAEliminar(null);
    mostrarToast(TOAST.BLOQUE_HORARIO_ELIMINADO);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingCursos || loadingCursadas || loadingMaterias || loadingAulas || loadingCiclos || loadingBloques || loadingHorarios;
  const conError = errorCursos || errorCursadas || errorMaterias || errorAulas || errorCiclos || errorBloques || errorHorarios;
  if (cargando || conError) return <EstadoCarga loading={cargando} error={conError} />;

  if (!curso) {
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
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Curso no encontrado</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            No existe un curso con el id {id}.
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

        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">
            Cursadas de {nombreCurso(curso)}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            {cicloActivo
              ? `Materias que se cursan en este curso durante el ciclo lectivo ${nombreCicloLectivo(cicloActivo)}${esCicloActual ? ' (actual)' : ''}.`
              : 'No hay un ciclo lectivo activo configurado.'}
          </p>
        </div>
      </div>

      {/* Aviso de ciclo histórico */}
      {cicloActivo && !esCicloActual && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container font-body text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[1.25rem] shrink-0">lock</span>
          Estás viendo un ciclo lectivo histórico. No se pueden agregar, editar ni eliminar bloques horarios para preservar el historial.
        </div>
      )}

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {cursadas.length} {cursadas.length === 1 ? 'cursada en total' : 'cursadas en total'}
      </p>

      {/* Tabla */}
      {!cicloActivo ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Marcá un ciclo lectivo como activo para ver las cursadas de este curso.
        </div>
      ) : cursadas.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Este curso no tiene cursadas registradas en el ciclo lectivo activo.
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Materia</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Aula</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Ciclo Lectivo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Tipo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Cant. de clases</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Bloques Horarios</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {cursadas.map(cursada => (
                  <tr key={cursada.id} className="hover:bg-surface-container-high transition-colors duration-150">
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{nombreMateria(cursada.materiaId)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">{nombreAula(cursada.aulaId)}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{nombreAnio(cursada.cicloLectivoId)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                        {cursada.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{cursada.cantidadClases}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {bloquesDeCursada(cursada.id).map(bloque => (
                          <span
                            key={bloque.id}
                            className="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-xs font-medium"
                          >
                            <button
                              type="button"
                              onClick={() => esCicloActual && abrirModalEdicionBloque(bloque)}
                              disabled={!esCicloActual}
                              title={esCicloActual ? 'Editar bloque horario' : 'No se puede editar: ciclo lectivo histórico'}
                              className="cursor-pointer disabled:cursor-not-allowed hover:underline"
                            >
                              {nombreBloqueHorario(bloque)}
                            </button>
                            <button
                              type="button"
                              onClick={() => setBloqueAEliminar(bloque.id)}
                              disabled={!esCicloActual}
                              title={esCicloActual ? 'Eliminar bloque horario' : 'No se puede eliminar: ciclo lectivo histórico'}
                              className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 rounded-full hover:bg-black/10 p-0.5 leading-none"
                            >
                              <span className="material-symbols-outlined text-[0.9rem] leading-none block">close</span>
                            </button>
                          </span>
                        ))}
                        <button
                          type="button"
                          onClick={() => handleAbrirModalNuevoBloque(cursada.id)}
                          disabled={!esCicloActual}
                          title={esCicloActual ? 'Agregar bloque horario' : 'No se puede agregar: ciclo lectivo histórico'}
                          className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 p-1 rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        >
                          <span className="material-symbols-outlined text-[1.1rem] leading-none block">add_circle</span>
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
                {cursadas.length} {cursadas.length === 1 ? 'cursada' : 'cursadas'}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {cursadas.map(cursada => (
              <div
                key={cursada.id}
                className="bg-background rounded-xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <p className="font-body text-body-sm text-on-surface font-medium">{nombreMateria(cursada.materiaId)}</p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                    {cursada.tipo}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                  <span>Aula: {nombreAula(cursada.aulaId)}</span>
                  <span>Ciclo: {nombreAnio(cursada.cicloLectivoId)}</span>
                  <span>{cursada.cantidadClases} clases</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 border-t border-outline-variant pt-3">
                  {bloquesDeCursada(cursada.id).map(bloque => (
                    <span
                      key={bloque.id}
                      className="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-xs font-medium"
                    >
                      <button
                        type="button"
                        onClick={() => esCicloActual && abrirModalEdicionBloque(bloque)}
                        disabled={!esCicloActual}
                        title={esCicloActual ? 'Editar bloque horario' : 'No se puede editar: ciclo lectivo histórico'}
                        className="cursor-pointer disabled:cursor-not-allowed hover:underline"
                      >
                        {nombreBloqueHorario(bloque)}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBloqueAEliminar(bloque.id)}
                        disabled={!esCicloActual}
                        title={esCicloActual ? 'Eliminar bloque horario' : 'No se puede eliminar: ciclo lectivo histórico'}
                        className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 rounded-full hover:bg-black/10 p-0.5 leading-none"
                      >
                        <span className="material-symbols-outlined text-[0.9rem] leading-none block">close</span>
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleAbrirModalNuevoBloque(cursada.id)}
                    disabled={!esCicloActual}
                    title={esCicloActual ? 'Agregar bloque horario' : 'No se puede agregar: ciclo lectivo histórico'}
                    className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 p-1 rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                  >
                    <span className="material-symbols-outlined text-[1.1rem] leading-none block">add_circle</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Modal nuevo / edición de bloque horario */}
      {modalBloqueAbierto && (
        <BloqueHorarioModal
          modoEdicion={modoEdicionBloque}
          form={formBloque}
          errores={erroresBloque}
          onClose={cerrarModalBloque}
          onGuardar={handleGuardarBloque}
          onChange={handleChangeBloque}
        />
      )}

      {/* Modal confirmación de eliminación de bloque horario */}
      {bloqueAEliminar !== null && (
        <ConfirmEliminar
          titulo="Eliminar Bloque Horario"
          mensaje="¿Estás seguro de que querés eliminar este bloque horario? Esta acción no se puede deshacer, y se eliminarán también las asignaciones horarias asociadas."
          onConfirmar={handleEliminarBloque}
          onCancelar={() => setBloqueAEliminar(null)}
        />
      )}

    </div>
  );
}

export default CursadasCurso;
