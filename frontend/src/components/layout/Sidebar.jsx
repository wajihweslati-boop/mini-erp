// frontend/src/components/layout/Sidebar.jsx
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  LayoutDashboard, 
  Building2, 
  FolderKanban, 
  Users, 
  Package, 
  ArrowLeftRight,
  Receipt,
  FileText,
  FilePlus,
  FileMinus,
  FileEdit,
  ShieldAlert,
  User,
  ClipboardList,
  LogOut,
  ChevronRight,
  X
} from 'lucide-react';
import './Layout.css';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [expandedMenus, setExpandedMenus] = useState({});
  
  const userRole = user?.role || 'commercial';

  // Structure du menu avec permissions par rôle
  const allMenuItems = [
    {
      path: '/dashboard',
      name: 'Tableau de bord',
      icon: LayoutDashboard,
      roles: ['admin', 'manager', 'commercial']
    },
    {
      path: '/mon-entreprise',
      name: 'Mon Entreprise',
      icon: Building2,
      roles: ['admin', 'manager']
    },
    {
      name: 'Gestion',
      icon: FolderKanban,
      roles: ['admin', 'manager'],
      submenu: [
        { path: '/clients', name: 'Clients', icon: Users, roles: ['admin', 'manager'] },
        { path: '/products', name: 'Produits', icon: Package, roles: ['admin', 'manager'] },
        { path: '/stock-movements', name: 'Mouvements de stock', icon: ArrowLeftRight, roles: ['admin', 'manager'] }
      ]
    },
    {
      name: 'Facturation',
      icon: Receipt,
      roles: ['admin', 'manager', 'commercial'],
      submenu: [
        { path: '/invoices', name: 'Factures', icon: FileText, roles: ['admin', 'manager', 'commercial'] },
        { path: '/invoice-create', name: 'Nouvelle facture', icon: FilePlus, roles: ['admin', 'manager', 'commercial'] },
        { path: '/quotes', name: 'Devis', icon: FileEdit, roles: ['admin', 'manager', 'commercial'] },
        { path: '/avoirs', name: 'Avoirs', icon: FileMinus, roles: ['admin', 'manager', 'commercial'] },
        { path: '/avoir-create', name: 'Nouvel avoir', icon: FilePlus, roles: ['admin', 'manager'] },
        { path: '/risk', name: 'Risques factures', icon: ShieldAlert, roles: ['admin', 'manager'] }
      ]
    },
    {
      path: '/users',
      name: 'Utilisateurs',
      icon: User,
      roles: ['admin']
    },
    {
      path: '/audit',
      name: "Journal d'audit",
      icon: ClipboardList,
      roles: ['admin']
    }
  ];

  // Filtrer les éléments de menu selon le rôle de l'utilisateur
  const filterMenuItems = (items) => {
    return items
      .filter(item => item.roles.includes(userRole))
      .map(item => {
        if (item.submenu) {
          const filteredSubmenu = item.submenu.filter(sub => sub.roles.includes(userRole));
          if (filteredSubmenu.length === 0) return null;
          return { ...item, submenu: filteredSubmenu };
        }
        return item;
      })
      .filter(Boolean);
  };

  const menuItems = filterMenuItems(allMenuItems);

  const toggleSubmenu = (index) => {
    setExpandedMenus(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const isActive = (path) => location.pathname === path;

  const isSubmenuActive = (submenu) => {
    return submenu.some(item => location.pathname === item.path);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={toggleSidebar}></div>}
      
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-icon">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="40" height="40" rx="10" fill="url(#navyGradient)"/>
              <path d="M12 20L17 25L28 14" stroke="#D69E2E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <defs>
                <linearGradient id="navyGradient" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#1A365D"/>
                  <stop offset="1" stopColor="#2C5282"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div className="logo-text">
            Mini<span>ERP</span>
          </div>
          <button className="sidebar-close" onClick={toggleSidebar} aria-label="Fermer le menu">
            <X size={20} />
          </button>
        </div>

        {/* Profil utilisateur - cliquable */}
        <Link to="/profile" className="sidebar-profile">
          <div className="profile-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="profile-info">
            <p className="profile-name">{user?.name || 'Utilisateur'}</p>
            <p className="profile-role">
              {user?.role === 'admin' ? 'Administrateur' : 
               user?.role === 'manager' ? 'Manager' : 'Commercial'}
            </p>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {menuItems.map((item, index) => {
            const IconComponent = item.icon;
            return (
              <div key={index} className="nav-item">
                {item.submenu ? (
                  <>
                    <div 
                      className={`nav-link ${expandedMenus[index] || isSubmenuActive(item.submenu) ? 'expanded' : ''}`}
                      onClick={() => toggleSubmenu(index)}
                    >
                      <span className="nav-icon">
                        <IconComponent size={20} />
                      </span>
                      <span className="nav-label">{item.name}</span>
                      <span className="nav-arrow">
                        <ChevronRight size={14} />
                      </span>
                    </div>
                    {(expandedMenus[index] || isSubmenuActive(item.submenu)) && (
                      <div className="submenu">
                        {item.submenu.map((sub, subIndex) => {
                          const SubIconComponent = sub.icon;
                          return (
                            <Link
                              key={subIndex}
                              to={sub.path}
                              className={`submenu-link ${isActive(sub.path) ? 'active' : ''}`}
                              onClick={toggleSidebar}
                            >
                              <span className="submenu-icon">
                                <SubIconComponent size={16} />
                              </span>
                              <span className="submenu-label">{sub.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    to={item.path}
                    className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                    onClick={toggleSidebar}
                  >
                    <span className="nav-icon">
                      <IconComponent size={20} />
                    </span>
                    <span className="nav-label">{item.name}</span>
                  </Link>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer - UNIQUEMENT DÉCONNEXION */}
        <div className="sidebar-footer">
          <div className="nav-link logout-link" onClick={handleLogout}>
            <span className="nav-icon">
              <LogOut size={20} />
            </span>
            <span className="nav-label">Déconnexion</span>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
