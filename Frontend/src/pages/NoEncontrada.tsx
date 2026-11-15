import { Link } from 'react-router-dom';

/** Vista 404: la ruta no existe. Se muestra dentro del layout, con la sesión iniciada. */
function NoEncontrada() {
    return (
        <div className="flex flex-col items-center justify-center gap-4 text-center py-24">
            <span className="material-symbols-outlined text-on-surface-variant text-[3.5rem]">search_off</span>
            <div>
                <h1 className="font-headline text-headline-md font-bold text-on-surface">
                    Página no encontrada
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant mt-1">
                    La dirección que buscás no existe o fue movida.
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

export default NoEncontrada;
