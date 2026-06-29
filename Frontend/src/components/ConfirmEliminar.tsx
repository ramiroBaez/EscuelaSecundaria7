interface ConfirmEliminarProps {
  onConfirmar: () => void; //setConfirmEliminar(false); navigate(-1); }
  onCancelar: () => void; //onCancelar={() => setConfirmEliminar(false)}
}

function ConfirmEliminar({ onConfirmar, onCancelar }: ConfirmEliminarProps) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onCancelar} />
      <div className="relative bg-background border border-outline-variant w-full max-w-[460px] rounded-2xl shadow-2xl overflow-hidden font-body">
        <div className="p-5 flex justify-between items-center border-b border-outline-variant/30">
          <h3 className="text-lg font-bold text-primary">Eliminar Estudiante</h3>
          <button
            onClick={onCancelar}
            className="cursor-pointer text-on-surface-variant hover:text-on-surface w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[1.25rem]">close</span>
          </button>
        </div>
        <div className="p-5 text-body-sm text-on-surface-variant leading-relaxed">
          ¿Estás seguro de que querés eliminar este estudiante? Esta acción no se puede deshacer.
        </div>
        <div className="px-5 pb-5 pt-2 flex justify-end gap-3">
          <button
            onClick={onCancelar}
            className="cursor-pointer px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant font-label text-label-md hover:bg-surface-container-high transition-colors duration-150"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirmar}
            className="cursor-pointer bg-[#800000] dark:bg-[#a8372b] hover:opacity-90 text-white font-label text-label-md px-5 py-2.5 rounded-xl transition-all font-bold shadow-md"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmEliminar;
