import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearToast } from '../redux/slices/interactionSlice';
import { Bell, Sparkles, UserCheck } from 'lucide-react';

export default function Navbar() {
  const toast = useSelector((state) => state.interactions.toast);
  const dispatch = useDispatch();

  React.useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        dispatch(clearToast());
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast, dispatch]);

  return (
    <header style={styles.header}>
      <div style={styles.left}>
        <span style={styles.title}>HCP Portal</span>
        <div style={styles.statusBadge}>
          <Sparkles size={14} color="#3b82f6" />
          <span>AI-Powered Agent Active</span>
        </div>
      </div>
      <div style={styles.right}>
        <button className="nav-icon-btn">
          <Bell size={20} />
        </button>
        <div style={styles.profile}>
          <div style={styles.avatar}>AJ</div>
          <div style={styles.profileText}>
            <span style={styles.name}>Anushika Jha</span>
            <span style={styles.role}>Medical Representative</span>
          </div>
        </div>
      </div>

      {/* Global Toast Notifications */}
      {toast && (
        <div className="toast-container">
          <div className="toast" style={{
            borderLeft: toast.type === 'error' ? '4px solid #ef4444' : '4px solid #22c55e'
          }}>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </header>
  );
}

const styles = {
  header: {
    height: '70px',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    backdropFilter: 'blur(12px)',
    width: '100%',
    position: 'sticky',
    top: 0,
    zIndex: 90
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  },
  title: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#0f172a'
  },
  statusBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#eff6ff',
    color: '#1e40af',
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 500
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px'
  },

  profile: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  avatar: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: '#3b82f6',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 600,
    fontSize: '14px'
  },
  profileText: {
    display: 'flex',
    flexDirection: 'column'
  },
  name: {
    fontSize: '14px',
    fontWeight: 500,
    color: '#0f172a'
  },
  role: {
    fontSize: '11px',
    color: '#64748b'
  }
};
