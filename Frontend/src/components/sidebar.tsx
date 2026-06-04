import { useState } from 'react';

export interface SubMenuItem { name: string; href: string; }
export interface MenuItem { id: string; label: string; icon: string; href?: string; subItems?: SubMenuItem[]; }
export interface SidebarProps { menu: MenuItem[]; rol: string; isOpen: boolean; onClose: () => void; }

function Sidebar({ menu, rol, isOpen, onClose }: SidebarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const toggleMenu = (id: string) => {
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  return (
    <>
      {/* Overlay fondo oscuro z-30 para quedar bajo la topbar */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden transition-opacity" 
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar z-40 y padding superior pt-20 para respetar la Topbar */}
      <nav 
        className={`fixed left-0 top-0 h-full w-[22.5rem] bg-surface-container border-r border-outline-variant py-6 pl-5 pr-1 pt-20 pb-8 z-40 transition-transform duration-300 ease-in-out flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
      >
        <button 
          onClick={onClose} 
          className="md:hidden absolute top-20 right-4 text-on-surface hover:text-primary transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[1.75rem]">close</span>
        </button>

        <div className="mb-8 pr-4 text-center mt-4 md:mt-0 shrink-0">
          <h2 className="text-xl font-bold text-on-surface whitespace-nowrap">
            Gestión Institucional
          </h2>
          <p className="text-sm font-medium text-on-surface-variant mt-1.5">
            {rol}
          </p>
        </div>

        <ul className="flex-1 space-y-2.5 overflow-y-auto pr-4 scrollbar-custom">
          {menu.map((item) => {
            if (!item.subItems) {
              return (
                <li key={item.id} className="mb-2.5">
                  <a href={item.href} className="flex items-center gap-3.5 px-4 py-3.5 rounded-xl bg-secondary-container text-on-secondary-container font-semibold transition-colors cursor-pointer active:opacity-80">
                    <span className="material-symbols-outlined text-[1.5rem]">{item.icon}</span>
                    <span className="text-base whitespace-nowrap">{item.label}</span>
                  </a>
                </li>
              );
            }

            const isOpenSub = openMenu === item.id;

            return (
              <li key={item.id} className="group">
                <button onClick={() => toggleMenu(item.id)} className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer ${isOpenSub ? 'bg-surface-container-high text-on-surface' : ''}`}>
                  <div className="flex items-center gap-3.5">
                    <span className="material-symbols-outlined text-[1.5rem]">{item.icon}</span>
                    <span className="text-base font-semibold text-left whitespace-nowrap">{item.label}</span>
                  </div>
                  <span className={`material-symbols-outlined text-[1.25rem] transition-transform duration-200 ${isOpenSub ? 'rotate-180' : ''}`}>
                    expand_more
                  </span>
                </button>
                <div className={`grid transition-all duration-300 ease-in-out ${isOpenSub ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <ul className="overflow-hidden">
                    <div className="mt-1.5 ml-[3.25rem] space-y-1.5 pb-2">
                      {item.subItems.map((subItem) => (
                        <li key={subItem.name}>
                          <a href={subItem.href} className="block px-4 py-2 rounded-lg text-sm font-medium text-on-surface-variant hover:text-primary transition-colors whitespace-nowrap">
                            {subItem.name}
                          </a>
                        </li>
                      ))}
                    </div>
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

export default Sidebar;