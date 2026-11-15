import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import ConfirmEliminar from './ConfirmEliminar';
import AulaModal from './AulaModal';
import { renderConAuth } from '../../test/helpers';
import { TOAST } from '../../constants/toastMessages';

describe('components/modals', () => {
  it('ConfirmEliminar llama a onConfirmar al confirmar y onCancelar + toast al cerrar', () => {
    const onConfirmar = vi.fn();
    const onCancelar = vi.fn();

    const { toastValue } = renderConAuth(
      <ConfirmEliminar
        titulo="Eliminar aula"
        mensaje="¿Seguro que querés eliminar Aula 1?"
        onConfirmar={onConfirmar}
        onCancelar={onCancelar}
      />,
    );

    expect(screen.getByText('¿Seguro que querés eliminar Aula 1?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(toastValue.mostrarToast).toHaveBeenCalledWith(TOAST.CANCELANDO_ELIMINACION);
    expect(onCancelar).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(onConfirmar).toHaveBeenCalled();
  });

  it('AulaModal renderiza formulario, muestra errores y dispara onGuardar/onClose', () => {
    const onGuardar = vi.fn();
    const onClose = vi.fn();
    const onChange = vi.fn();

    const { toastValue, rerender } = renderConAuth(
      <AulaModal
        modoEdicion={false}
        form={{ nombre: '', capacidad: '' }}
        errores={{ nombre: 'El nombre es obligatorio' }}
        onClose={onClose}
        onGuardar={onGuardar}
        onChange={onChange}
      />,
    );

    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar Aula' }));
    expect(onGuardar).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(toastValue.mostrarToast).toHaveBeenCalledWith(TOAST.CANCELANDO_CARGA);
    expect(onClose).toHaveBeenCalled();

    rerender(
      <AulaModal
        modoEdicion={true}
        form={{ nombre: 'Aula 101', capacidad: '30' }}
        errores={{}}
        onClose={onClose}
        onGuardar={onGuardar}
        onChange={onChange}
      />,
    );
    expect(screen.getByDisplayValue('Aula 101')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(toastValue.mostrarToast).toHaveBeenCalledWith(TOAST.CANCELANDO_EDICION);
  });
});
