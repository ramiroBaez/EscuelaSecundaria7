const ESTADO_CLASES: Record<string, string> = {
  regular:  'bg-secondary-container text-on-secondary-container',
  egresado: 'bg-surface-container-high text-on-surface',
  libre:    'bg-surface-variant text-on-surface-variant',
  desertor: 'bg-error-container text-error',
};

export function estadoClase(estado: string) {
  return ESTADO_CLASES[estado] ?? 'bg-surface-container text-on-surface-variant';
}

interface EstadoBadgeProps {
  estado: string;
}

function EstadoBadge({ estado }: EstadoBadgeProps) {
  return (
    <span className={`w-fit px-2.5 py-1 rounded-full font-label text-xs font-medium capitalize ${estadoClase(estado)}`}>
      {estado}
    </span>
  );
}

export default EstadoBadge;
