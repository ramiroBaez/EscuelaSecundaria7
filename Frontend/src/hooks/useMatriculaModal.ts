import { useState } from 'react';
import { matriculaSchema } from '../types/schemas/matriculaSchema';
import type { FormMatricula, ErroresMatricula } from '../types/formTypes/matriculaFormTypes';
import { formVacioMatricula } from '../constants/matriculaForm';

export function useMatriculaModal() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [form, setForm]                 = useState<FormMatricula>({ ...formVacioMatricula });
  const [errores, setErrores]           = useState<ErroresMatricula>({});

  const abrirModal = () => {
    setForm({ ...formVacioMatricula });
    setErrores({});
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioMatricula });
    setErrores({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresMatricula]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const validarForm = (): boolean => {
    const resultado = matriculaSchema.safeParse(form);
    if (!resultado.success) {
      const errs: ErroresMatricula = {};
      resultado.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ErroresMatricula;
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
