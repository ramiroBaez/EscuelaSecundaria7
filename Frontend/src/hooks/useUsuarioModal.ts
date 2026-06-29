import { useState } from 'react';
import type { Usuario } from '../types/Usuario';
import { usuarioSchema } from '../types/schemas/usuarioSchema';
import type { FormUsuario, ErroresUsuario } from '../types/usuarioFormTypes';
import { FORM_USUARIO_VACIO } from '../types/usuarioFormTypes';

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

  const abrirModalEdicion = (user: Usuario) => {
    setUsuarioEditando(user.id);
    setForm({
      apellido: user.apellido,
      nombre:   user.nombre,
      email:    user.email,
      rol:      user.rol,
      estado:   user.estado,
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
  const handleChange = (campo: Exclude<keyof FormUsuario, 'estado'>, valor: string) => {
    setForm(prev => ({ ...prev, [campo]: valor }));
    if (errores[campo as keyof ErroresUsuario]) {
      setErrores(prev => ({ ...prev, [campo]: undefined }));
    }
  };

  // Para los botones segmentados de estado
  const handleEstado = (valor: 'activo' | 'inactivo') => {
    setForm(prev => ({ ...prev, estado: valor }));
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
    handleEstado,
    validarForm,
  };
}
