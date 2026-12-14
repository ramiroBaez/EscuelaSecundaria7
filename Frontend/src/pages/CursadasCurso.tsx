import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApiFetch } from '../hooks/useApiFetch';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import { useCursadaModal } from '../hooks/useCursadaModal';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';
import { PERMISOS } from '../constants/permisos';
import { apiFetch, ApiError } from '../services/api';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Cursada } from '../types/Cursada';
import type { Inscripcion } from '../types/Inscripcion';
import type { Materia } from '../types/Materia';
import type { Aula } from '../types/Aula';
import { cicloLectivoActual, nombreCicloLectivo, type CicloLectivo } from '../types/CicloLectivo';
import { nombreBloqueHorario, type BloqueHorario } from '../types/BloqueHorario';
import { DIAS_SEMANA_OPCIONES } from '../constants/bloqueHorarioForm';
import { TOAST } from '../constants/toastMessages';
import CursadaModal from '../components/modals/CursadaModal';
import ConfirmEliminar from '../components/modals/ConfirmEliminar';
import EstadoCarga from '../components/elements/EstadoCarga';
import CicloEnVista from '../components/elements/CicloEnVista';

import TarjetaMobile from '../components/elements/TarjetaMobile';
function CursadasCurso() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useApiFetch<Curso[]>('/cursos');
  const { data: cursadasData, setData: setCursadas, recargar: recargarCursadas, loading: loadingCursadas, error: errorCursadas } = useApiFetch<Cursada[]>('/cursadas');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');
  const { data: aulasData, loading: loadingAulas, error: errorAulas } = useApiFetch<Aula[]>('/aulas');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');
  const { data: bloquesData, setData: setBloques, recargar: recargarBloques, loading: loadingBloques, error: errorBloques } = useApiFetch<BloqueHorario[]>('/bloques-horarios');
  const { tienePermiso } = useAuth();
  const { data: inscripcionesData, loading: loadingInscripciones, error: errorInscripciones } = useApiFetch<Inscripcion[]>(
    tienePermiso(PERMISOS.INSCRIPCIONES.ver) ? '/inscripciones' : null,
  );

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

  // Las materias ofrecidas son las del nivel del curso (una materia se cursa en el nivel al que pertenece).
  const materiaOpciones = materias.filter(m => m.activo && m.nivel === curso?.nivel).map(m => ({ id: m.id, label: m.nombre }));
  const aulaOpciones = aulas.filter(a => a.habilitada).map(a => ({ id: a.id, label: a.nombre }));

  const [cursadaAEliminar, setCursadaAEliminar] = useState<number | null>(null);
  const { mostrarToast, mostrarError } = useToast();
  const tieneInscripciones = (cursadaId: number) =>
    (inscripcionesData ?? []).some(i => i.cursadaId === cursadaId);

  const {
    modalAbierto: modalCursadaAbierto, modoEdicion: modoEdicionCursada, idEditando: idEditandoCursada,
    form: formCursada, errores: erroresCursada, erroresBloques, errorSinBloques,
    abrirModalNuevo: abrirModalNuevoCursada, abrirModalEdicion: abrirModalEdicionCursada, cerrarModal: cerrarModalCursada,
    handleChange: handleChangeCursada, handleBloqueChange, agregarBloque, eliminarBloque, validarForm: validarFormCursada,
  } = useCursadaModal();

  // ── Guardar cursada (y sus bloques horarios: los existentes se reutilizan, los que no
  // tienen id se crean junto con la cursada, y los que se quitaron del form se eliminan) ──

  const handleGuardarCursada = async () => {
    if (!validarFormCursada() || !curso || !cicloActivo) return;

    const idsBloquesForm = formCursada.bloques.filter(b => b.id !== undefined).map(b => b.id as number);
    const bloquesExistentesDeCursada = modoEdicionCursada && idEditandoCursada !== null
      ? bloques.filter(b => b.cursadaId === idEditandoCursada)
      : [];
    const idsBloquesAEliminar = bloquesExistentesDeCursada.filter(b => !idsBloquesForm.includes(b.id)).map(b => b.id);

    const materiaElegida = materias.find(m => m.id === Number(formCursada.materiaId))!;
    const aulaElegida = aulas.find(a => a.id === Number(formCursada.aulaId))!;

    try {
      // 1) Cursada: PUT/POST no devuelven curso/materia/aula/cicloLectivo anidados (solo el
      // listado y el detalle los incluyen) — se reconstruyen acá con lo que ya tenemos.
      let cursadaGuardada: Cursada;
      if (modoEdicionCursada && idEditandoCursada !== null) {
        const actualizada = await apiFetch<Cursada>(`/cursadas/${idEditandoCursada}`, {
          method: 'PUT',
          body: JSON.stringify({ materiaId: Number(formCursada.materiaId), aulaId: Number(formCursada.aulaId), tipo: formCursada.tipo }),
        });
        cursadaGuardada = { ...actualizada, curso, materia: materiaElegida, aula: aulaElegida, cicloLectivo: cicloActivo };
      } else {
        const creada = await apiFetch<Cursada>('/cursadas', {
          method: 'POST',
          body: JSON.stringify({
            cursoId: curso.id, cicloLectivoId: cicloActivo.id,
            materiaId: Number(formCursada.materiaId), aulaId: Number(formCursada.aulaId),
            tipo: formCursada.tipo, cantidadClases: 0,
          }),
        });
        cursadaGuardada = { ...creada, curso, materia: materiaElegida, aula: aulaElegida, cicloLectivo: cicloActivo };
      }

      // 2) Bloques horarios de la cursada: se actualizan los existentes, se crean los nuevos y
      // recién después se borran los sacados del form. El orden importa: el profesor está
      // vinculado a la cursada por sus bloques, y los nuevos heredan ese vínculo de los viejos.
      const bloquesGuardados: BloqueHorario[] = [];
      for (const b of formCursada.bloques) {
        if (b.id !== undefined) {
          const actualizado = await apiFetch<BloqueHorario>(`/bloques-horarios/${b.id}`, {
            method: 'PUT',
            body: JSON.stringify({ dia: b.dia, horaIni: b.horaIni, horaFin: b.horaFin }),
          });
          bloquesGuardados.push({ ...actualizado, cursada: cursadaGuardada });
        } else {
          const creado = await apiFetch<BloqueHorario>('/bloques-horarios', {
            method: 'POST',
            body: JSON.stringify({ cursadaId: cursadaGuardada.id, dia: b.dia, horaIni: b.horaIni, horaFin: b.horaFin }),
          });
          bloquesGuardados.push({ ...creado, cursada: cursadaGuardada });
        }
      }
      for (const idBloque of idsBloquesAEliminar) {
        await apiFetch(`/bloques-horarios/${idBloque}`, { method: 'DELETE' });
      }

      setBloques(prev => [
        ...(prev ?? []).filter(b => b.cursadaId !== cursadaGuardada.id),
        ...bloquesGuardados,
      ]);

      if (modoEdicionCursada && idEditandoCursada !== null) {
        setCursadas(prev => (prev ?? []).map(c => c.id === idEditandoCursada ? cursadaGuardada : c));
        cerrarModalCursada();
        mostrarToast(TOAST.CURSADA_MODIFICADA);
      } else {
        setCursadas(prev => [...(prev ?? []), cursadaGuardada]);
        cerrarModalCursada();
        mostrarToast(TOAST.CURSADA_CREADA);
      }
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo guardar la cursada.');
      // El guardado tiene varios pasos (cursada y bloques): si uno falla, los anteriores ya
      // quedaron en el back. Se vuelve a pedir todo para que la pantalla no muestre un estado viejo
      // (y un reintento no intente crear de nuevo lo que ya existe).
      recargarCursadas();
      recargarBloques();
    }
  };

  // ── Eliminar cursada (también elimina los bloques horarios asociados) ──

  const handleEliminarCursada = async () => {
    if (cursadaAEliminar === null) return;
    try {
      const bloquesDeLaCursada = bloques.filter(b => b.cursadaId === cursadaAEliminar);
      await apiFetch(`/cursadas/${cursadaAEliminar}`, { method: 'DELETE' });
      // Borrar la cursada no borra en cascada sus bloques horarios (la FK es SetNull, no
      // Cascade): se borran también a mano para no dejar bloques sueltos sin cursada.
      for (const b of bloquesDeLaCursada) {
        await apiFetch(`/bloques-horarios/${b.id}`, { method: 'DELETE' });
      }
      setCursadas(prev => (prev ?? []).filter(c => c.id !== cursadaAEliminar));
      setBloques(prev => (prev ?? []).filter(b => b.cursadaId !== cursadaAEliminar));
      mostrarToast(TOAST.CURSADA_ELIMINADA);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo eliminar la cursada.');
      // Si falló después de borrar la cursada pero antes de terminar con sus bloques, se
      // vuelve a pedir todo para que la pantalla refleje el estado real del backend.
      recargarCursadas();
      recargarBloques();
    } finally {
      setCursadaAEliminar(null);
    }
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingCursos || loadingCursadas || loadingMaterias || loadingAulas || loadingCiclos || loadingBloques || loadingInscripciones;
  const conError = errorCursos || errorCursadas || errorMaterias || errorAulas || errorCiclos || errorBloques || errorInscripciones;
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

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-headline text-headline-md font-bold text-on-surface">
              Cursadas de {nombreCurso(curso)}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              {cicloActivo
                ? 'Materias que se cursan en este curso durante el ciclo lectivo en vista.'
                : 'No hay un ciclo lectivo activo configurado.'}
            </p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-3 shrink-0">
            {cicloActivo && <CicloEnVista ciclo={cicloActivo} soloLectura={!esCicloActual} />}
            {cicloActivo && esCicloActual && tienePermiso(PERMISOS.CURSADAS.crear) && (
              <button
                onClick={abrirModalNuevoCursada}
                className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm"
              >
                <span className="material-symbols-outlined text-[1.25rem]">add</span>
                Nueva Cursada
              </button>
            )}
          </div>
        </div>
      </div>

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
                  <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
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
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{cursada.cantidadClases || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {bloquesDeCursada(cursada.id).length === 0 ? (
                          <span className="font-body text-xs text-on-surface-variant">Sin bloques</span>
                        ) : (
                          bloquesDeCursada(cursada.id).map(bloque => (
                            <span
                              key={bloque.id}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container/50 text-on-secondary-container font-label text-xs font-medium"
                            >
                              {nombreBloqueHorario(bloque)}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-xs">
                        <button
                          onClick={() => navigate(`/estructura-institucional/cursos/${curso.id}/cursadas/${cursada.id}/inscripciones`)}
                          className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title="Ver inscripciones"
                          aria-label="Ver inscripciones"
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                        </button>
                        {tienePermiso(PERMISOS.CURSADAS.editar) && (
                        <button aria-label="Editar"
                          onClick={() => esCicloActual && abrirModalEdicionCursada(cursada, bloquesDeCursada(cursada.id))}
                          disabled={!esCicloActual}
                          className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                          title={esCicloActual ? 'Editar cursada' : 'No se puede editar: ciclo lectivo histórico'}
                        >
                          <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                        </button>
                        )}
                        {tienePermiso(PERMISOS.CURSADAS.eliminar) && (() => {
                          const conInscripciones = tieneInscripciones(cursada.id);
                          const deshabilitado = !esCicloActual || conInscripciones;
                          const motivo = !esCicloActual
                            ? 'No se puede eliminar: ciclo lectivo histórico'
                            : conInscripciones
                              ? 'No se puede eliminar: la cursada tiene inscripciones asociadas'
                              : 'Eliminar cursada';
                          return (
                            <button aria-label="Eliminar"
                              onClick={() => !deshabilitado && setCursadaAEliminar(cursada.id)}
                              disabled={deshabilitado}
                              className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                              title={motivo}
                            >
                              <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                            </button>
                          );
                        })()}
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
              <TarjetaMobile
                key={cursada.id}
                info={
                  <p className="font-body text-body-sm text-on-surface font-medium">{nombreMateria(cursada.materiaId)}</p>
                }
                acciones={
                  <>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container text-on-secondary-container">
                      {cursada.tipo}
                    </span>
                    <div className="flex items-center gap-xs">
                      <button
                        onClick={() => navigate(`/estructura-institucional/cursos/${curso.id}/cursadas/${cursada.id}/inscripciones`)}
                        className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title="Ver inscripciones"
                        aria-label="Ver inscripciones"
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">visibility</span>
                      </button>
                      {tienePermiso(PERMISOS.CURSADAS.editar) && (
                      <button aria-label="Editar"
                        onClick={() => esCicloActual && abrirModalEdicionCursada(cursada, bloquesDeCursada(cursada.id))}
                        disabled={!esCicloActual}
                        className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                        title={esCicloActual ? 'Editar cursada' : 'No se puede editar: ciclo lectivo histórico'}
                      >
                        <span className="material-symbols-outlined text-[1.25rem]">edit</span>
                      </button>
                      )}
                      {tienePermiso(PERMISOS.CURSADAS.eliminar) && (() => {
                        const conInscripciones = tieneInscripciones(cursada.id);
                        const deshabilitado = !esCicloActual || conInscripciones;
                        const motivo = !esCicloActual
                          ? 'No se puede eliminar: ciclo lectivo histórico'
                          : conInscripciones
                            ? 'No se puede eliminar: la cursada tiene inscripciones asociadas'
                            : 'Eliminar cursada';
                        return (
                          <button aria-label="Eliminar"
                            onClick={() => !deshabilitado && setCursadaAEliminar(cursada.id)}
                            disabled={deshabilitado}
                            className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error transition-colors duration-150"
                            title={motivo}
                          >
                            <span className="material-symbols-outlined text-[1.25rem]">delete</span>
                          </button>
                        );
                      })()}
                    </div>
                  </>
                }
              >
                <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                  <span>Aula: {nombreAula(cursada.aulaId)}</span>
                  <span>Ciclo: {nombreAnio(cursada.cicloLectivoId)}</span>
                  <span>{cursada.cantidadClases > 0 ? `${cursada.cantidadClases} clases` : '—'}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 border-t border-outline-variant pt-3">
                  {bloquesDeCursada(cursada.id).length === 0 ? (
                    <span className="font-body text-xs text-on-surface-variant">Sin bloques horarios</span>
                  ) : (
                    bloquesDeCursada(cursada.id).map(bloque => (
                      <span
                        key={bloque.id}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container/50 text-on-secondary-container font-label text-xs font-medium"
                      >
                        {nombreBloqueHorario(bloque)}
                      </span>
                    ))
                  )}
                </div>
              
              </TarjetaMobile>
            ))}
          </div>
        </>
      )}

      {/* Modal nuevo / edición de cursada (incluye la gestión de sus bloques horarios) */}
      {modalCursadaAbierto && (
        <CursadaModal
          modoEdicion={modoEdicionCursada}
          form={formCursada}
          errores={erroresCursada}
          erroresBloques={erroresBloques}
          errorBloques={errorSinBloques}
          materiaOpciones={materiaOpciones}
          aulaOpciones={aulaOpciones}
          onClose={cerrarModalCursada}
          onGuardar={handleGuardarCursada}
          onChange={handleChangeCursada}
          onBloqueChange={handleBloqueChange}
          onAgregarBloque={agregarBloque}
          onEliminarBloque={eliminarBloque}
        />
      )}

      {/* Modal confirmación de eliminación de cursada */}
      {cursadaAEliminar !== null && (
        <ConfirmEliminar
          titulo="Eliminar Cursada"
          mensaje="¿Estás seguro de que querés eliminar esta cursada? Esta acción no se puede deshacer, y se eliminarán también sus bloques horarios."
          onConfirmar={handleEliminarCursada}
          onCancelar={() => setCursadaAEliminar(null)}
        />
      )}

    </div>
  );
}

export default CursadasCurso;
