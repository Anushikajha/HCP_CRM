import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, PenTool, Activity, Users, Settings } from 'lucide-react';

export default function Sidebar() {
  const links = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { name: 'Log Interaction', path: '/log', icon: <PenTool size={20} /> }
  ];

  return (
    <aside style={styles.sidebar}>
      <div style={styles.logoContainer}>
        <Activity size={28} color="#3b82f6" />
        <span style={styles.logoText}>PulseCRM <span style={styles.logoBadge}>HCP</span></span>
      </div>
      <nav style={styles.nav}>
        {links.map((link) => (
          <NavLink
            key={link.name}
            to={link.path}
            style={({ isActive }) => ({
              ...styles.link,
              backgroundColor: isActive ? 'rgba(37, 99, 235, 0.15)' : 'transparent',
              color: isActive ? '#3b82f6' : '#94a3b8',
              borderLeft: isActive ? '4px solid #3b82f6' : '4px solid transparent'
            })}
          >
            {link.icon}
            <span>{link.name}</span>
          </NavLink>
        ))}
      </nav>
      <div style={styles.footer}>
        <div style={styles.userInfo}>
          <Users size={16} color="#94a3b8" />
          <span>Anushika Jha(Rep)</span>
        </div>
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    width: '260px',
    backgroundColor: '#0f172a',
    color: '#94a3b8',
    height: '100vh',
    position: 'fixed',
    top: 0,
    left: 0,
    display: 'flex',
    flexDirection: 'column',
    padding: '24px 16px',
    borderRight: '1px solid #1e293b',
    zIndex: 100
  },
  logoContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '40px',
    padding: '0 8px'
  },
  logoText: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#ffffff',
    letterSpacing: '-0.5px'
  },
  logoBadge: {
    fontSize: '11px',
    backgroundColor: '#3b82f6',
    color: 'white',
    padding: '2px 6px',
    borderRadius: '4px',
    marginLeft: '4px',
    verticalAlign: 'middle'
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    flexGrow: 1
  },
  link: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '8px',
    textDecoration: 'none',
    fontSize: '15px',
    fontWeight: 500,
    transition: 'all 0.2s ease-in-out'
  },
  footer: {
    borderTop: '1px solid #1e293b',
    paddingTop: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    color: '#64748b'
  }
};
