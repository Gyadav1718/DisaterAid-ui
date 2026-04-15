import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard    from './pages/Dashboard';
import Victims      from './pages/Victims';
import Shelters     from './pages/Shelters';
import Teams        from './pages/Teams';
import Resources    from './pages/Resources';
import Distribution from './pages/Distribution';
import Reports      from './pages/Reports';
import AuditLog     from './pages/AuditLog';
import './App.css';

const navItems = [
  { to: '/',             label: '📊 Dashboard'    },
  { to: '/victims',      label: '🧑 Victims'       },
  { to: '/shelters',     label: '🏕️ Shelters'      },
  { to: '/teams',        label: '🚒 Teams'         },
  { to: '/resources',    label: '📦 Resources'     },
  { to: '/distribution', label: '🚚 Distribution'  },
  { to: '/reports',      label: '📋 Reports'       },
  { to: '/audit',        label: '🔍 Audit Log'     },
];

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <aside className="sidebar">
          <div className="sidebar-header">
            <span className="sidebar-icon">🆘</span>
            <div>
              <div className="sidebar-title">DisasterAid</div>
              <div className="sidebar-sub">Relief Management System</div>
            </div>
          </div>
          <nav>
            {navItems.map(n => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'}
                className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">Group 17 | DBMS Mini Project</div>
        </aside>
        <main className="main-content">
          <Routes>
            <Route path="/"             element={<Dashboard />} />
            <Route path="/victims"      element={<Victims />} />
            <Route path="/shelters"     element={<Shelters />} />
            <Route path="/teams"        element={<Teams />} />
            <Route path="/resources"    element={<Resources />} />
            <Route path="/distribution" element={<Distribution />} />
            <Route path="/reports"      element={<Reports />} />
            <Route path="/audit"        element={<AuditLog />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
