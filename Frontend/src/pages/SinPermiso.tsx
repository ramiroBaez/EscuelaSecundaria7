import { Link } from 'react-router-dom';

/** Vista 403: se muestra cuando el usuario está autenticado pero no tiene el rol requerido. */
function SinPermiso() {
    return (
        <div className="flex flex-col items-center justify-center gap-4 text-center py-24">
            <span className="material-symbols-outlined text-error text-[3.5rem]">block</span>
            <div>
                <h1 className="font-headline text-headline-md font-bold text-on-surface">
                    No tenés permiso para ver esta sección
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant mt-1">
                    Tu rol no tiene acceso a esta pantalla. Si creés que es un error, consultá con un administrador.
                </p>
            </div>
            <Link
                to="/"
                className="mt-2 bg-primary text-background font-label text-sm py-2.5 px-5 rounded-lg cursor-pointer font-semibold shadow-xs hover:opacity-90 transition-opacity"
            >
                Volver al inicio
            </Link>
        </div>
    );
}

export default SinPermiso;
