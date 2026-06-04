import { useState, useEffect } from 'react';

export interface TopbarProps {
    nombreEscuela: string;
    usuario: string;
    onToggleMenu?: () => void;
}

function Topbar({ nombreEscuela, usuario, onToggleMenu }: TopbarProps) {
    const [menuAbierto, setMenuAbierto] = useState<boolean>(false);
    const [esOscuro, setEsOscuro] = useState<boolean>(false);

    useEffect(() => {
        setEsOscuro(document.documentElement.classList.contains('dark'));
    }, []);

    const cambiarTema = () => {
        setEsOscuro(prev => {
            if (prev) {
                document.documentElement.classList.remove('dark');
                return false;
            } else {
                document.documentElement.classList.add('dark');
                return true;
            }
        });
    };

    return (
        <header className="bg-background border-b border-outline-variant shadow-sm flex justify-between items-center w-full px-4 sm:px-6 h-16 fixed top-0 z-50 transition-colors duration-300">
            
            <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
                <button
                    onClick={onToggleMenu}
                    className="md:hidden text-on-surface hover:opacity-80 transition-opacity flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Abrir menú"
                >
                    <span className="material-symbols-outlined text-[1.75rem]">menu</span>
                </button>

                <h1 className="font-headline text-lg sm:text-2xl font-bold text-primary truncate m-0 p-0">
                    {nombreEscuela}
                </h1>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                <label className="theme-toggle-switch" title="Cambiar tema">
                    <input
                        type="checkbox"
                        checked={esOscuro}
                        onChange={cambiarTema}
                    />
                    <span className="theme-toggle-slider">
                        <span className="material-symbols-outlined theme-toggle-icon select-none" style={{ fontSize: '0.875rem', width: '0.875rem', height: '0.875rem', overflow: 'hidden' }}>
                            light_mode
                        </span>
                        <span className="material-symbols-outlined theme-toggle-icon select-none" style={{ fontSize: '0.875rem', width: '0.875rem', height: '0.875rem', overflow: 'hidden' }}>
                            dark_mode
                        </span>
                    </span>
                </label>

                <div className="relative">
                    <button
                        onClick={() => setMenuAbierto(!menuAbierto)}
                        type="button"
                        title="Opciones de usuario"
                        className="w-10 h-10 rounded-full bg-secondary-container border border-outline-variant flex items-center justify-center text-on-secondary-container font-bold cursor-pointer select-none hover:opacity-80 transition-opacity shrink-0"
                    >
                        {usuario}
                    </button>

                    {menuAbierto && (
                        <div className="absolute right-0 mt-2 w-48 border rounded-lg shadow-lg py-1 z-50 bg-surface-container-high border-outline-variant text-left flex flex-col">
                            {/* --- OPCIÓN: MI PERFIL --- */}
                            <button
                                type="button"
                                className="w-full px-4 py-2.5 text-sm text-on-surface hover:bg-surface-variant flex items-center gap-3 cursor-pointer border-none bg-transparent transition-colors"
                            >
                                <span className="material-symbols-outlined text-[1.25rem]">account_circle</span>
                                Mi Perfil
                            </button>

                            {/* --- SEPARADOR --- */}
                            <hr className="border-outline-variant my-1" />

                            {/* --- OPCIÓN: CERRAR SESIÓN --- */}
                            <button
                                type="button"
                                className="w-full px-4 py-2.5 text-sm text-error hover:bg-error-container hover:text-error flex items-center gap-3 cursor-pointer border-none bg-transparent transition-colors"
                            >
                                <span className="material-symbols-outlined text-[1.25rem]">logout</span>
                                Cerrar Sesión
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

export default Topbar;