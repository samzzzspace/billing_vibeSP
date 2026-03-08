import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Receipt, History, Package, Users } from 'lucide-react';

export function Layout() {
  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/billing', icon: Receipt, label: 'New Bill' },
    { to: '/history', icon: History, label: 'History' },
    { to: '/products', icon: Package, label: 'Products' },
    { to: '/customers', icon: Users, label: 'Customers' },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans print:bg-white print:h-auto">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm z-10 print:hidden">
        <div className="h-16 flex items-center px-6 border-b border-slate-200">
          <h1 className="text-2xl font-bold text-blue-600 tracking-tight">BILLING</h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <item.icon className="w-5 h-5 mr-3" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-auto print:overflow-visible">
        <Outlet />
      </main>
    </div>
  );
}
