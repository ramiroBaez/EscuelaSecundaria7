
interface RegularidadProps{

    mas_12_faltas: number;

}

function AlertasRegularidad ( {mas_12_faltas}: RegularidadProps){

    return(
        <>
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden flex flex-col">
                <div className="p-md border-b border-outline-variant bg-error-container flex items-center gap-sm">
                    <span className="material-symbols-outlined text-error">warning</span>
                    <h3 className="font-headline-md text-headline-md text-on-error-container text-[#93000a]">Alertas de Regularidad</h3>
                </div>
                <ul className="divide-y divide-outline-variant flex-1 bg-surface-container-lowest">
                    <li className="p-md flex justify-between items-center hover:bg-surface-bright transition-colors">
                        <div>
                        <p className="font-label-md text-label-md text-on-surface">Alumnos cerca del límite de inasistencias</p>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">Revisar legajos con más de 12 faltas.</p>
                        </div>
                        <span className="px-sm py-xs bg-error text-on-error rounded-full text-[#FFFF]">{`${mas_12_faltas>0? mas_12_faltas : "Sin"} ${mas_12_faltas==1?"Caso":"Casos"}`}</span>
                    </li>
                </ul>
                <div className="p-sm bg-surface-container border-t border-outline-variant text-center">
                    <button className="text-primary font-label text-label-md hover:underline cursor-pointer">Revisar</button>
                </div>
            </div>
        </>
    )  

}

export default AlertasRegularidad;