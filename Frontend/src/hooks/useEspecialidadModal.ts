import { useState } from 'react';
import type { Especialidad } from '../types/Especialidad';
import { especialidadSchema } from '../types/schemas/especialidadSchema';
import type { FormEspecialidad, ErroresEspecialidad } from '../types/formTypes/especialidadFormTypes';
import { formVacioEspecialidad } from '../constants/especialidadForm';

export function useEspecialidadModal() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion]   = useState(false);
  const [idEditando, setIdEditando]     = useState<number | null>(null);
  const [form, setForm]                 = useState<FormEspecialidad>({ ...formVacioEspecialidad });
  const [errores, setErrores]           = useState<ErroresEspecialidad>({});

  const abrirModalNuevo = () => {
    setForm({ ...formVacioEspecialidad });
    setErrores({});
    setModoEdicion(false);
    setIdEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (esp: Especialidad) => {
    setForm({ nombre: esp.nombre });
    setErrores({});
    setModoEdicion(true);
    setIdEditando(esp.id);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioEspecialidad });
    setErrores({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresEspecialidad]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const validarForm = (especialidadesExistentes: Especialidad[] = []): boolean => {
    const resultado = especialidadSchema.safeParse(form);
    if (!resultado.success) {
      const errs: ErroresEspecialidad = {};
      resultado.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ErroresEspecialidad;
        if (!errs[f]) errs[f] = issue.message;
      });
      setErrores(errs);
      return false;
    }

    const yaExiste = especialidadesExistentes.some(esp =>
      esp.id !== idEditando && esp.nombre.trim().toLowerCase() === form.nombre.trim().toLowerCase()
    );
    if (yaExiste) {
      setErrores({ nombre: 'Ya existe una especialidad con este nombre' });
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
