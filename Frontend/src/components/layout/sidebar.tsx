import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTema } from '../../hooks/useTema';

export interface SubMenuItem { name: string; href: string; }
export interface MenuItem { id: string; label: string; icon: string; href: string; subItems?: SubMenuItem[]; }
export interface SidebarProps { menu: MenuItem[]; rol: string; isOpen: boolean; onClose: () => void; }

function Sidebar({ menu, rol, isOpen, onClose }: SidebarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const location = useLocation();
  const { esOscuro, cambiarTema } = useTema();

  // Ajuste de estado durante el render (no en un efecto): cada vez que cambia
  // la ruta, si hay un ítem padre cuyo submenú contiene la ruta activa, lo
  // abrimos automáticamente. `pathnameSincronizado` actúa como "clave" para
  // detectar el cambio y evitar que esto se repita en cada render.
  const [pathnameSincronizado, setPathnameSincronizado] = useState<string | null>(null);
  if (location.pathname !== pathnameSincronizado) {
    setPathnameSincronizado(location.pathname);
    const activeParent = menu.find(item =>
      item.subItems?.some(subItem => subItem.href === location.pathname) ||
      (item.href !== '/' && location.pathname.startsWith(item.href))
    );
    if (activeParent) {
      setOpenMenu(activeParent.id);
    }
  }

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const toggleMenu = (id: string) => {
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  return (
    <>
      {/* Overlay para móviles */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden transition-opacity" 
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <nav 
        className={`fixed left-0 top-0 h-full w-[22.5rem] bg-surface-container border-r border-outline-variant py-6 pl-5 pr-1 pt-20 pb-8 z-40 transition-transform duration-300 ease-in-out flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* Botón de cierre para móviles */}
        <button 
          onClick={onClose} 
          className="md:hidden absolute top-20 right-4 text-on-surface hover:text-primary transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[1.75rem]">close</span>
        </button>

        {/* Cabecera del Sidebar */}
        <div className="mb-8 pr-4 text-center mt-4 md:mt-0 shrink-0">
          <h2 className="text-xl font-bold text-on-surface whitespace-nowrap">
            Gestión Institucional
          </h2>
          <p className="text-sm font-medium text-on-surface-variant mt-1.5">
            {rol}
          </p>
        </div>

        {/* Lista de Navegación */}
        <ul className="flex-1 space-y-2.5 overflow-y-auto pr-4 scrollbar-custom">
          {menu.map((item) => {
            // -- RENDERIZADO DE ÍTEMS SIMPLES (SIN SUBMENÚ) --
            if (!item.subItems) {
              const isActive = location.pathname === item.href;

              return (
                <li key={item.id} className="mb-2.5">
                  <Link
                    to={item.href}
                    className={`flex items-center gap-3.5 px-4 py-3.5 rounded-xl font-semibold transition-colors cursor-pointer active:opacity-80
                      ${isActive
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                      }`}
                  >
                    <span className="material-symbols-outlined text-[1.5rem]">{item.icon}</span>
                    <span className="text-base whitespace-nowrap">{item.label}</span>
                  </Link>
                </li>
              );
            }

            // -- RENDERIZADO DE ÍTEMS CON SUBMENÚ --
            const isOpenSub = openMenu === item.id;
            
            // Lógica para detectar si el padre debe estar resaltado (si la ruta empieza con su href o un hijo coincide)
            const isParentActive = 
              (item.href !== '/' && location.pathname.startsWith(item.href)) || 
              item.subItems.some(subItem => location.pathname === subItem.href);

            return (
              <li key={item.id} className="group">
                <button 
                  onClick={() => toggleMenu(item.id)} 
                  className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl transition-colors cursor-pointer 
                    ${isParentActive 
                      ? 'bg-secondary-container text-on-secondary-container font-semibold' 
                      : isOpenSub
                        ? 'bg-surface-container-high text-on-surface'
                        : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                    }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span className="material-symbols-outlined text-[1.5rem]">{item.icon}</span>
                    <span className="text-base font-semibold text-left whitespace-nowrap">{item.label}</span>
                  </div>
                  <span className={`material-symbols-outlined text-[1.25rem] transition-transform duration-200 ${isOpenSub ? 'rotate-180' : ''}`}>
                    expand_more
                  </span>
                </button>

                {/* Lista de Sub-ítems (Acordeón) */}
                <div className={`grid transition-all duration-300 ease-in-out ${isOpenSub ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <ul className="overflow-hidden">
                    <div className="mt-1.5 ml-[3.25rem] space-y-1.5 pb-2">
                      {item.subItems.map((subItem) => {
                        const isSubItemActive =
                          location.pathname === subItem.href ||
                          location.pathname.startsWith(subItem.href + '/');

                        return (
                          <li key={subItem.name}>
                            <Link
                              to={subItem.href}
                              className={`block px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap
                                ${isSubItemActive
                                  ? 'bg-secondary-container/50 text-primary font-bold'
                                  : 'text-on-surface-variant hover:text-primary'
                                }`}
                            >
                              {subItem.name}
                            </Link>
                          </li>
                        );
                      })}
                    </div>
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Switch de tema: en desktop ya está en el Topbar, acá solo se muestra en mobile/tablet. */}
        <div className="lg:hidden shrink-0 pt-4 mt-4 border-t border-outline-variant pr-4 flex items-center justify-between">
          <span className="text-sm font-medium text-on-surface-variant">Cambiar tema</span>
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
        </div>
      </nav>
    </>
  );
}

export default Sidebar;