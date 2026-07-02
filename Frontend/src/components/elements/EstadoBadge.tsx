import { estadoClase } from '../../constants/estadoClases';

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
