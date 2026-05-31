export interface Seccion {
    id: number;
    icono: string;
    titulo: string;
    descripcion: string;
}

export interface SeccionCardProps {
    secciones: Seccion[];
}

function SeccionCard({ secciones }: SeccionCardProps) {
    return(
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-md">
            {secciones.map( (seccion) => (
                <div key={seccion.id} className="group bg-[var(--color-surface-container-high)] p-6 rounded-xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-300 flex flex-col gap-4 cursor-pointer">
                    
                    {/* Ícono y Título */}
                    <div className="flex items-center gap-sm">
                        <span className=" material-symbols-outlined text-primary !text-[32px] group-hover:scale-110 transition-transform duration-200">
                            {seccion.icono}
                        </span>
                        <h3 className="font-headline text-xl text-on-surface">
                            {seccion.titulo}
                        </h3>
                    </div>

                    {/* Descripción */}
                    <p className="font-body text-body-md text-on-surface-variant flex-grow">
                        {seccion.descripcion}
                    </p>
                
                    {/* Enlace de Acceder */}
                    <a href="#" className="text-primary font-bold text-label-md mt-sm flex items-center gap-xs">
                        Acceder 
                        <span className="material-symbols-outlined !text-sm">arrow_forward</span> 
                    </a>
                    </div>)
            )}
        </div>
    );
}

export default SeccionCard;