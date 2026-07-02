import { useState } from 'react';
import type { Usuario } from '../types/Usuario';
import type { Personal } from '../types/Personal';
import { usuarioSchema } from '../types/schemas/usuarioSchema';
import type { FormUsuario, ErroresUsuario } from '../types/usuarioFormTypes';
import { FORM_USUARIO_VACIO } from '../constants/usuarioForm';
import { formatCuil } from '../types/estudianteFormTypes';

export function useUsuarioModal() {
  const [modalAbierto,    setModalAbierto]    = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<string | null>(null);
  const [form,            setForm]            = useState<FormUsuario>(FORM_USUARIO_VACIO);
  const [errores,         setErrores]         = useState<ErroresUsuario>({});

  const abrirModalNuevo = () => {
    setUsuarioEditando(null);
    setForm(FORM_USUARIO_VACIO);
    setErrores({});
    setModalAbierto(true);
  };

  const abrirModalEdicion = (user: Usuario, personal: Personal) => {
    setUsuarioEditando(user.id);
    setForm({
      apellido: personal.apellido,
      nombre:   personal.nombre,
      email:    personal.email,
      dni:      String(personal.dni),
      cuil:     personal.cuil,
      telefono: personal.telefono,
      rol:      user.rol,
    });
    setErrores({});
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm(FORM_USUARIO_VACIO);
    setErrores({});
  };

  // Para texto: limpia el error del campo al escribir
  const handleChange = (campo: keyof FormUsuario, valor: string) => {
    const formatted = campo === 'cuil' ? formatCuil(valor) : valor;
    setForm(prev => ({ ...prev, [campo]: formatted }));
    if (errores[campo as keyof ErroresUsuario]) {
      setErrores(prev => ({ ...prev, [campo]: undefined }));
    }
  };

  const validarForm = (): boolean => {
    const resultado = usuarioSchema.safeParse(form);

    if (resultado.success) {
      setErrores({});
      return true;
    }

    const errs: ErroresUsuario = {};
    resultado.error.issues.forEach(issue => {
      const campo = String(issue.path[0]) as keyof ErroresUsuario;
      if (!errs[campo]) errs[campo] = issue.message;
    });
    setErrores(errs);
    return false;
  };

  return {
    modalAbierto,
    usuarioEditando,
    form,
    errores,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal,
    handleChange,
    validarForm,
  };
}
