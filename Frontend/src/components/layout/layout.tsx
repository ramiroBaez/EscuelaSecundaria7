import { useState, type ReactNode } from 'react';
import Sidebar from './sidebar';
import Topbar from './topbar';
import { topbarProps, menuData } from '../../types/layoutProps';

export interface LayoutProps {
    children: ReactNode;
}

function Layout({ children }: LayoutProps) {
    const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
    
    return (
        <div className="min-h-screen bg-background">

            <Topbar 
                {...topbarProps} 
                onToggleMenu={() => setIsSidebarOpen(!isSidebarOpen)}
            />

            <Sidebar 
            menu={menuData} 
            rol="Administrador" 
            isOpen={isSidebarOpen} 
            onClose={() => setIsSidebarOpen(false)} 
            />

            <main className="pt-16 md:pl-[22.5rem] transition-all duration-300 ease-in-out min-h-screen">
                <div className="p-4 sm:p-6 lg:p-8">
                    {children}
                </div>
            </main>
        </div>
    );
}

export default Layout;