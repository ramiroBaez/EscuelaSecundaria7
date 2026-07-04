import { useState } from 'react';
import type { BloqueHorario } from '../types/BloqueHorario';
import { bloqueHorarioSchema } from '../types/schemas/bloqueHorarioSchema';
import type { FormBloqueHorario, ErroresBloqueHorario } from '../types/formTypes/bloqueHorarioFormTypes';
import { formVacioBloqueHorario } from '../constants/bloqueHorarioForm';

export function useBloqueHorarioModal() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion]   = useState(false);
  const [idEditando, setIdEditando]     = useState<number | null>(null);
  const [form, setForm]                 = useState<FormBloqueHorario>({ ...formVacioBloqueHorario });
  const [errores, setErrores]           = useState<ErroresBloqueHorario>({});

  const abrirModalNuevo = () => {
    setForm({ ...formVacioBloqueHorario });
    setErrores({});
    setModoEdicion(false);
    setIdEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (bloque: BloqueHorario) => {
    setForm({ dia: bloque.dia, horaIni: bloque.horaIni, horaFin: bloque.horaFin });
    setErrores({});
    setModoEdicion(true);
    setIdEditando(bloque.id);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioBloqueHorario });
    setErrores({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresBloqueHorario]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const validarForm = (): boolean => {
    const resultado = bloqueHorarioSchema.safeParse(form);
    if (!resultado.success) {
      const errs: ErroresBloqueHorario = {};
      resultado.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ErroresBloqueHorario;
        if (!errs[f]) errs[f] = issue.message;
      });
      setErrores(errs);
      return false;
    }
    setErrores({});
    return true;
  };

  return {
    modalAbierto,
    modoEdicion,
    idEditando,
    form,
    errores,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal,
    handleChange,
    validarForm,
  };
}
