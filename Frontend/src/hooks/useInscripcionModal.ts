import { useState } from 'react';
import { inscripcionSchema } from '../types/schemas/inscripcionSchema';
import type { FormInscripcion, ErroresInscripcion } from '../types/formTypes/inscripcionFormTypes';
import { formVacioInscripcion } from '../constants/inscripcionForm';

export function useInscripcionModal() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [form, setForm]                 = useState<FormInscripcion>({ ...formVacioInscripcion });
  const [errores, setErrores]           = useState<ErroresInscripcion>({});

  const abrirModal = () => {
    setForm({ ...formVacioInscripcion });
    setErrores({});
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioInscripcion });
    setErrores({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresInscripcion]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const validarForm = (): boolean => {
    const resultado = inscripcionSchema.safeParse(form);
    if (!resultado.success) {
      const errs: ErroresInscripcion = {};
      resultado.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ErroresInscripcion;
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
    form,
    errores,
    abrirModal,
    cerrarModal,
    handleChange,
    validarForm,
  };
}
