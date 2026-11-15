import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Buscador } from './Buscador';
import EstadoBadge from './EstadoBadge';
import EstadoCarga from './EstadoCarga';
import PorcentajeAsistencia from './PorcentajeAsistencia';
import SelectTipoInscripcion from './SelectTipoInscripcion';
import CampoDetalle from './CampoDetalle';

describe('components/elements', () => {
  it('Buscador muestra el valor y dispara onChange al escribir', () => {
    const onChange = vi.fn();
    render(<Buscador value="matemática" onChange={onChange} placeholder="Buscar..." />);

    const input = screen.getByPlaceholderText('Buscar...') as HTMLInputElement;
    expect(input.value).toBe('matemática');

    fireEvent.change(input, { target: { value: 'historia' } });
    expect(onChange).toHaveBeenCalledWith('historia');
  });

  it('EstadoBadge renderiza el estado recibido', () => {
    const { rerender } = render(<EstadoBadge estado="Regular" />);
    expect(screen.getByText('Regular')).toBeInTheDocument();

    rerender(<EstadoBadge estado="Libre" />);
    expect(screen.getByText('Libre')).toBeInTheDocument();
  });

  it('EstadoCarga muestra indicador de carga o mensaje de error', () => {
    const { rerender, container } = render(<EstadoCarga loading={true} error={null} />);
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();

    rerender(<EstadoCarga loading={false} error="Fallo de red" />);
    expect(screen.getByText(/Error al cargar los datos: Fallo de red/)).toBeInTheDocument();
  });

  it('PorcentajeAsistencia distingue >= 75%, < 75% y null', () => {
    const { rerender, container } = render(<PorcentajeAsistencia porcentaje={null} />);
    expect(container.textContent).toMatch(/-|sin datos|—/i);

    rerender(<PorcentajeAsistencia porcentaje={75} />);
    expect(screen.getByText(/75/)).toBeInTheDocument();

    rerender(<PorcentajeAsistencia porcentaje={74} />);
    expect(screen.getByText(/74/)).toBeInTheDocument();
  });

  it('SelectTipoInscripcion respeta soloOyente e intensificacionesRestantes', () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <SelectTipoInscripcion
        valor="Oyente"
        onSelect={onSelect}
        soloOyente="Superposición horaria"
        intensificacionesRestantes={0}
      />,
    );

    expect(screen.getByText('Oyente')).toBeInTheDocument();
    expect(screen.getByText('lock')).toBeInTheDocument();

    rerender(
      <SelectTipoInscripcion
        valor="Normal"
        onSelect={onSelect}
        intensificacionesRestantes={0}
      />,
    );

    const trigger = screen.getAllByRole('button', { name: /Normal/i })[0];
    fireEvent.click(trigger);

    const btnIntens = screen.getByRole('button', { name: /Intensifica/i });
    expect(btnIntens).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Recupera/i }));
    expect(onSelect).toHaveBeenCalledWith('Recupera');
  });

  it('CampoDetalle muestra etiqueta y valor', () => {
    render(<CampoDetalle label="DNI" value="40123456" />);
    expect(screen.getByText('DNI')).toBeInTheDocument();
    expect(screen.getByText('40123456')).toBeInTheDocument();
  });
});
