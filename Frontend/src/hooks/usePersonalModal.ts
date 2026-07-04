import { useState } from 'react';
import type { Personal } from '../types/Personal';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import { personalSchema, horarioSchema } from '../types/schemas/personalSchema';
import type {
  FormPersonal,
  ErroresPrincipalesPersonal,
  ErroresHorario,
  HorarioForm,
} from '../types/formTypes/personalFormTypes';
import { horarioVacio, formVacioPersonal } from '../constants/personalForm';
import { formatCuil } from '../types/formTypes/estudianteFormTypes';

export function usePersonalModal() {
  const [modalAbierto, setModalAbierto]       = useState(false);
  const [modoEdicion, setModoEdicion]         = useState(false);
  const [personalIdEditando, setPersonalIdEditando] = useState<string | null>(null);
  const [form, setForm]                       = useState<FormPersonal>({ ...formVacioPersonal, horarios: [{ ...horarioVacio }] });
  const [errores, setErrores]                 = useState<ErroresPrincipalesPersonal>({});
  const [erroresHorarios, setErroresHorarios] = useState<ErroresHorario[]>([{}]);

  const abrirModalNuevo = () => {
    setForm({ ...formVacioPersonal, horarios: [{ ...horarioVacio }] });
    setErrores({});
    setErroresHorarios([{}]);
    setModoEdicion(false);
    setPersonalIdEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (personal: Personal, horariosExistentes: AsignacionHoraria[] = []) => {
    const horarios = horariosExistentes.length > 0
      ? horariosExistentes.map(h => ({
          tipoCargo: h.tipoCargo,
          bloqueHorarioId: String(h.bloqueHorarioId),
          situacionRevista: h.situacionRevista,
          fechaIni: h.fechaIni,
          fechaFin: h.fechaFin,
        }))
      : [{ ...horarioVacio }];
    setForm({
      apellido: personal.apellido,
      nombre:   personal.nombre,
      email:    personal.email,
      dni:      String(personal.dni),
      cuil:     personal.cuil,
      telefono: personal.telefono,
      horarios,
    });
    setErrores({});
    setErroresHorarios(horarios.map(() => ({})));
    setModoEdicion(true);
    setPersonalIdEditando(personal.id);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioPersonal, horarios: [{ ...horarioVacio }] });
    setErrores({});
    setErroresHorarios([{}]);
  };

  const handleChange = (campo: keyof Omit<FormPersonal, 'horarios'>, valor: string) => {
    const formatted = campo === 'cuil' ? formatCuil(valor) : valor;
    setForm(prev => ({ ...prev, [campo]: formatted }));
    if (errores[campo]) {
      setErrores(prev => ({ ...prev, [campo]: undefined }));
    }
  };

  const handleHorarioChange = (idx: number, campo: keyof HorarioForm, valor: string) => {
    setForm(prev => {
      const horarios = [...prev.horarios];
      horarios[idx] = { ...horarios[idx], [campo]: valor };
      return { ...prev, horarios };
    });
    setErroresHorarios(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [campo]: undefined };
      return next;
    });
  };

  const agregarHorario = () => {
    setForm(prev => ({ ...prev, horarios: [...prev.horarios, { ...horarioVacio }] }));
    setErroresHorarios(prev => [...prev, {}]);
  };

  const eliminarHorario = (idx: number) => {
    setForm(prev => ({ ...prev, horarios: prev.horarios.filter((_, i) => i !== idx) }));
    setErroresHorarios(prev => prev.filter((_, i) => i !== idx));
  };

  const validarForm = (): boolean => {
    const { horarios, ...camposPrincipales } = form;
    const resultadoPrincipal = personalSchema.safeParse(camposPrincipales);

    const sinAsignaciones = horarios.length === 0;

    const nuevosErroresHorarios: ErroresHorario[] = horarios.map(h => {
      const res = horarioSchema.safeParse(h);
      if (res.success) return {};
      const errs: ErroresHorario = {};
      res.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof HorarioForm;
        if (!errs[f]) errs[f] = issue.message;
      });
      return errs;
    });

    const hayErroresHorarios = nuevosErroresHorarios.some(e => Object.keys(e).length > 0);

    if (!resultadoPrincipal.success || hayErroresHorarios || sinAsignaciones) {
      if (!resultadoPrincipal.success) {
        const errs: ErroresPrincipalesPersonal = {};
        resultadoPrincipal.error.issues.forEach(issue => {
          const f = String(issue.path[0]) as keyof ErroresPrincipalesPersonal;
          if (!errs[f]) errs[f] = issue.message;
        });
        setErrores(errs);
      }
      setErroresHorarios(nuevosErroresHorarios);
      return false;
    }

    setErrores({});
    setErroresHorarios(horarios.map(() => ({})));
    return true;
  };

  return {
    modalAbierto,
    modoEdicion,
    personalIdEditando,
    form,
    errores,
    erroresHorarios,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal,
    handleChange,
    handleHorarioChange,
    agregarHorario,
    eliminarHorario,
    validarForm,
  };
}
