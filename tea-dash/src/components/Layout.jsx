import React from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import '../styles/layout.css';

const Layout = () => {
  const location = useLocation();

  const menuItems = [
    { path: '/dashboard', label: '数据概览', icon: '📊' },
    { path: '/tea-bricks', label: '茶砖管理', icon: '🧱' },
    { path: '/batches', label: '批次管理', icon: '📦' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">🍵</span>
          <span className="logo-text">黑茶金花管理</span>
        </div>

        <nav className="nav-menu">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-item-active' : ''}`
              }
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">师</div>
            <div>
              <div className="user-name">茶厂师傅</div>
              <div className="user-role">管理员</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
