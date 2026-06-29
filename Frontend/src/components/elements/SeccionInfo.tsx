interface SeccionInfoProps {
  icono: string;
  titulo: string;
  children: React.ReactNode;
}

function SeccionInfo({ icono, titulo, children }: SeccionInfoProps) {
  return (
    <div className="bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
      <div className="flex items-center gap-sm px-6 py-4 border-b border-outline-variant bg-surface-container">
        <span className="material-symbols-outlined text-primary text-[1.5rem]">{icono}</span>
        <h2 className="font-label text-label-md font-bold text-on-surface">{titulo}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

export default SeccionInfo;
