import { useState } from 'react';
import type { Usuario } from '../types/Usuario';
import type { Personal } from '../types/Personal';
import { crearUsuarioSchema } from '../types/schemas/usuarioSchema';
import type { FormUsuario, ErroresUsuario } from '../types/formTypes/usuarioFormTypes';
import { FORM_USUARIO_VACIO } from '../constants/usuarioForm';

export function useUsuarioModal() {
  const [modalAbierto,    setModalAbierto]    = useState(false);
  const [modoEdicion,     setModoEdicion]     = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<number | null>(null);
  const [form,            setForm]            = useState<FormUsuario>(FORM_USUARIO_VACIO);
  const [errores,         setErrores]         = useState<ErroresUsuario>({});

  const abrirModalNuevo = (personal?: Personal) => {
    setModoEdicion(false);
    setUsuarioEditando(null);
    setForm({
      ...FORM_USUARIO_VACIO,
      personalId: personal ? String(personal.id) : '',
      apellido: personal?.apellido ?? '',
      nombre: personal?.nombre ?? '',
    });
    setErrores({});
    setModalAbierto(true);
  };

  const abrirModalEdicion = (user: Usuario, personal: Personal) => {
    setModoEdicion(true);
    setUsuarioEditando(user.id);
    setForm({
      personalId: String(personal.id),
      apellido: personal.apellido,
      nombre: personal.nombre,
      contrasenia: '',
      rolIds: (user.roles ?? []).map(r => r.id),
    });
    setErrores({});
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setModoEdicion(false);
    setUsuarioEditando(null);
    setForm(FORM_USUARIO_VACIO);
    setErrores({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresUsuario]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handlePersonalChange = (personalId: string, personal?: Personal) => {
    setForm(prev => ({
      ...prev,
      personalId,
      apellido: personal?.apellido ?? '',
      nombre: personal?.nombre ?? '',
    }));
    if (errores.personalId) {
      setErrores(prev => ({ ...prev, personalId: undefined }));
    }
  };

  const handleRolesChange = (rolIds: number[]) => {
    setForm(prev => ({ ...prev, rolIds }));
    if (errores.rolIds) {
      setErrores(prev => ({ ...prev, rolIds: undefined }));
    }
  };

  const validarForm = (requierePersonal = false): boolean => {
    const resultado = crearUsuarioSchema(modoEdicion, requierePersonal).safeParse(form);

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
    modoEdicion,
    usuarioEditando,
    form,
    errores,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal,
    handleChange,
    handlePersonalChange,
    handleRolesChange,
    validarForm,
  };
}
