import {useState, useEffect} from 'react';

export interface TopbarProps {
    nombreEscuela: string;
    usuario: string;
}

function Topbar({ nombreEscuela, usuario}: TopbarProps) {
    const [menuAbierto, setMenuAbierto] = useState<boolean>(false);
    const [esOscuro, setEsOscuro] = useState<boolean>(false);

    useEffect(() => {
        setEsOscuro(document.documentElement.classList.contains('dark'));
    }, []);

    const cambiarTema = () => {
        if (esOscuro) {
            document.documentElement.classList.remove('dark');
            setEsOscuro(false);
        } else {
            document.documentElement.classList.add('dark');
            setEsOscuro(true);
        }
    };

    return (
        <header className="bg-[var(--background)] border-b border-outline-variant shadow-sm flex justify-between items-center w-full px-lg h-16 fixed top-0 z-50 transition-colors duration-300">

            <div className="flex items-center gap-md">
                <h1 className="font-headline text-headline-md font-bold text-primary whitespace-nowrap m-0 p-0" style={{ letterSpacing: 'normal' }}>
                    {nombreEscuela}
                </h1>
            </div>

            <div className="flex items-center gap-md">
                <label className="theme-toggle-switch" title="Cambiar tema">
                    <input
                        type="checkbox"
                        checked={esOscuro}
                        onChange={cambiarTema}
                    />
                    <span className="theme-toggle-slider">
                        <span 
                            className="material-symbols-outlined theme-toggle-icon select-none"
                            style={{ fontSize: '14px', width: '14px', height: '14px', overflow: 'hidden' }}
                        >
                            light_mode
                        </span>
                        <span 
                            className="material-symbols-outlined theme-toggle-icon select-none"
                            style={{ fontSize: '14px', width: '14px', height: '14px', overflow: 'hidden' }}
                        >
                            dark_mode
                        </span>
                    </span>
                </label>

                <div className="relative">
                    <button
                        onClick={() => setMenuAbierto(!menuAbierto)}
                        type="button"
                        title="Opciones de usuario"
                        className="w-10 h-10 rounded-full bg-secondary-container border border-outline-variant flex items-center justify-center text-on-secondary-container font-bold cursor-pointer select-none hover:opacity-80 transition-opacity"
                >
                        {usuario}
                    </button>

                    {menuAbierto && (
                        <div className="absolute right-0 mt-2 w-48 border rounded-lg shadow-lg py-1 z-50 bg-surface-container-high border-outline-variant text-left">
                            <button
                                type="button"
                                className="w-full px-4 py-2 text-xs text-on-surface hover:bg-surface-variant flex items-center gap-2 cursor-pointer border-none bg-transparent"
                            >
                                <span className="material-symbols-outlined text-[18px]">account_circle</span>
                                Mi Perfil
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

export default Topbar;