import { useState } from 'react';

// --- INTERFACES ---
export interface SubMenuItem {
  name: string;
  href: string;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  href?: string;
  subItems?: SubMenuItem[];
}

// --- INTERFAZ DE SIDEBARPROP ---
export interface SidebarProps {
  menu: MenuItem[];
  rol: string;
}

// --- SIDEBAR ---
function Sidebar({ menu, rol}: SidebarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const toggleMenu = (id: string) => {
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  return (
    <nav className="hidden md:flex flex-col h-full w-[360px] left-0 top-0 fixed bg-surface-container border-r border-outline-variant py-8 pl-5 pr-1 pt-24 z-40 transition-all duration-200 ease-in-out">
      
      {/*--- CABECERA DE LA SIDEBAR ---*/}
      <div className="mb-10 pr-4 text-center">
        <h2 className="text-2xl font-bold text-on-surface whitespace-nowrap">
          Gestión Institucional
        </h2>
        <p className="text-base font-medium text-on-surface-variant mt-2">
          {rol}
        </p>
      </div>

      {/*--- LISTA DE OPCIONES DEL MENU ---*/ }
      <ul className="flex-1 space-y-3 overflow-y-auto pr-4 scrollbar-custom">
        {menu.map((item) => {
          if (!item.subItems) {
            return (
              <li key={item.id} className="mb-3">
                <a
                  href={item.href}
                  className="flex items-center gap-4 px-4 py-4 rounded-xl bg-secondary-container text-on-secondary-container font-semibold transition-colors cursor-pointer active:opacity-80"
                >
                  <span className="material-symbols-outlined text-[28px]">{item.icon}</span>
                  <span className="text-lg whitespace-nowrap">{item.label}</span>
                </a>
              </li>
            );
          }

          {/*--- ABRIR UNA OPCION ---*/}
          const isOpen = openMenu === item.id;

          return (
            // --- OPCION DEL MENU ---
            <li key={item.id} className="group">
              <button
                onClick={() => toggleMenu(item.id)}
                className={`w-full flex items-center justify-between px-4 py-4 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer ${
                  isOpen ? 'bg-surface-container-high text-on-surface' : ''
                }`}
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-[28px]">{item.icon}</span>
                  <span className="text-lg font-semibold text-left whitespace-nowrap">{item.label}</span>
                </div>
                <span
                  className={`material-symbols-outlined text-[24px] transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                >
                  expand_more
                </span>
              </button>
              
              <div
                className={`grid transition-all duration-300 ease-in-out ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                {/*--- LISTA DEL SUBMENÚ ---*/}
                <ul className="overflow-hidden">
                  <div className="mt-2 ml-[60px] space-y-2 pb-3">
                    {item.subItems.map((subItem) => (
                      <li key={subItem.name}>
                        <a
                          href={subItem.href}
                          className="block px-4 py-2.5 rounded-lg text-base font-medium text-on-surface-variant hover:text-primary transition-colors whitespace-nowrap"
                        >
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

      {/*--- BOTON DE CERRAR SESION ---*/}
      <div className="mt-auto pr-4 pt-6">
        <button className="w-full flex items-center justify-center cursor-pointer gap-3 px-4 py-4 rounded-xl text-error hover:bg-error hover:text-surface-container transition-colors text-lg font-bold border border-error/20">
          <span className="material-symbols-outlined text-[28px]">logout</span>
          Cerrar Sesión
        </button>
      </div>
    </nav>
  );
}

export default Sidebar;