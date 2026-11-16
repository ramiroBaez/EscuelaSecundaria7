import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Desplegable, { Combobox, DesplegableMultiple } from './Desplegable';

const OPCIONES = [
  { valor: '1', etiqueta: '1° nivel' },
  { valor: '2', etiqueta: '2° nivel' },
  { valor: '3', etiqueta: '3° nivel' },
];

describe('Desplegable', () => {
  it('no monta la lista mientras está cerrado y la renderiza en body al abrir (fuera del contenedor con overflow)', () => {
    const { container } = render(
      <div style={{ overflow: 'auto' }}>
        <Desplegable opciones={OPCIONES} valor="" onChange={vi.fn()} placeholder="Elegí" />
      </div>,
    );
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Elegí/ }));

    const lista = screen.getByRole('listbox');
    expect(document.body.contains(lista)).toBe(true);
    expect(container.contains(lista)).toBe(false);
    expect(screen.getByRole('button', { name: /Elegí/ })).toHaveAttribute('aria-expanded', 'true');
  });

  it('elige una opción, avisa el valor y cierra la lista', () => {
    const onChange = vi.fn();
    render(<Desplegable opciones={OPCIONES} valor="" onChange={onChange} placeholder="Elegí" />);

    fireEvent.click(screen.getByRole('button', { name: /Elegí/ }));
    fireEvent.click(screen.getByRole('button', { name: '2° nivel' }));

    expect(onChange).toHaveBeenCalledWith('2');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('se cierra con Esc sin propagarlo al modal, y al tocar afuera', () => {
    const alEscape = vi.fn();
    document.addEventListener('keydown', alEscape);
    render(<Desplegable opciones={OPCIONES} valor="" onChange={vi.fn()} placeholder="Elegí" />);

    fireEvent.click(screen.getByRole('button', { name: /Elegí/ }));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(alEscape).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Elegí/ }));
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
    document.removeEventListener('keydown', alEscape);
  });

  it('con buscador filtra las opciones', () => {
    render(<Desplegable opciones={OPCIONES} valor="" onChange={vi.fn()} placeholder="Elegí" buscador />);

    fireEvent.click(screen.getByRole('button', { name: /Elegí/ }));
    fireEvent.change(screen.getByLabelText('Buscar opción'), { target: { value: '3' } });

    expect(screen.getByRole('button', { name: '3° nivel' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '1° nivel' })).toBeNull();
  });

  it('Combobox filtra al escribir y muestra la etiqueta elegida', () => {
    const onChange = vi.fn();
    render(<Combobox opciones={OPCIONES} valor="2" onChange={onChange} ariaLabel="Nivel" />);

    const input = screen.getByRole('combobox', { name: 'Nivel' }) as HTMLInputElement;
    expect(input.value).toBe('2° nivel');

    fireEvent.change(input, { target: { value: '1°' } });
    fireEvent.click(screen.getByRole('button', { name: '1° nivel' }));
    expect(onChange).toHaveBeenCalledWith('1');
  });

  it('DesplegableMultiple acumula opciones sin cerrar la lista', () => {
    const onChange = vi.fn();
    render(<DesplegableMultiple opciones={OPCIONES} valores={['1']} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: /1° nivel/ }));
    fireEvent.click(screen.getByRole('button', { name: '2° nivel' }));

    expect(onChange).toHaveBeenCalledWith(['1', '2']);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });
});
