import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import TarjetaMobile from './TarjetaMobile';

describe('TarjetaMobile', () => {
  it('pone la info arriba y las acciones en su propia fila alineada a la derecha', () => {
    render(
      <TarjetaMobile info={<p>Matemática</p>} acciones={<button>Editar</button>}>
        <span>Pie</span>
      </TarjetaMobile>,
    );

    const info = screen.getByText('Matemática').parentElement!;
    const acciones = screen.getByRole('button', { name: 'Editar' }).parentElement!;
    expect(info.className).toContain('min-w-0');
    expect(acciones.className).toContain('justify-end');
    expect(info.nextElementSibling).toBe(acciones);
    expect(screen.getByText('Pie')).toBeInTheDocument();
  });

  it('sin acciones no renderiza la fila de acciones', () => {
    const { container } = render(<TarjetaMobile info={<p>Solo info</p>} />);
    expect(container.querySelectorAll('.justify-end')).toHaveLength(0);
  });
});
