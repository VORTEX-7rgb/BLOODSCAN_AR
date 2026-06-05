import React from 'react';
import { useNavigation } from '../context/NavigationContext';
import type { Page } from '../context/NavigationContext';
import { 
  LayoutDashboard, 
  Scan, 
  MessageSquare, 
  History, 
  MapPin, 
  ShieldCheck, 
  LogOut, 
  RefreshCw,
  UserCheck
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { currentPage, navigateTo, user, logout, pendingSyncCount, syncOfflineQueue, isOnline } = useNavigation();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scanner', label: 'AR Scanner', icon: Scan },
    { id: 'assistant', label: 'AI Health Assistant', icon: MessageSquare },
    { id: 'history', label: 'Patient History', icon: History },
    { id: 'nearby', label: 'Nearby Clinics', icon: MapPin },
  ];

  if (user?.role === 'admin') {
    menuItems.push({ id: 'admin', label: 'Admin Console', icon: ShieldCheck });
  }

  return (
    <aside style={{
      width: '260px',
      position: 'fixed',
      top: 0,
      left: 0,
      bottom: 0,
      zIndex: 900,
      borderRight: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      padding: '2rem 1.5rem',
      paddingTop: '6rem' /* Space below global Navbar header */
    }} className="glass-panel sidebar-desktop">
      {/* Navigation list */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigateTo(item.id as Page)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '0.85rem 1.25rem',
                border: 'none',
                borderRadius: '10px',
                cursor: 'pointer',
                fontSize: '0.95rem',
                fontWeight: 600,
                textAlign: 'left',
                width: '100%',
                transition: 'all var(--transition-fast)',
                backgroundColor: isActive ? 'var(--accent-glow)' : 'transparent',
                color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                borderLeft: isActive ? '3px solid var(--accent-primary)' : '3px solid transparent',
              }}
              className="sidebar-link"
            >
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Offline Sync Area */}
      {pendingSyncCount > 0 && (
        <div className="glass-card" style={{
          padding: '1rem',
          marginBottom: '1rem',
          borderRadius: '12px',
          borderColor: 'var(--color-warning)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem'
        }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-warning)', fontWeight: 600 }}>
            {pendingSyncCount} Scan(s) Offline
          </span>
          <button 
            className="btn btn-primary" 
            onClick={syncOfflineQueue}
            disabled={!isOnline}
            style={{ 
              padding: '0.4rem 0.8rem', 
              fontSize: '0.8rem', 
              backgroundColor: isOnline ? 'var(--color-warning)' : 'var(--text-muted)',
              display: 'flex', 
              gap: '0.3rem', 
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%'
            }}
          >
            <RefreshCw size={13} className={isOnline ? 'animate-spin' : ''} />
            {isOnline ? 'Sync Now' : 'Connect to Sync'}
          </button>
        </div>
      )}

      {/* User profile drawer */}
      {user && (
        <div style={{
          borderTop: '1px solid var(--border-color)',
          paddingTop: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'var(--bg-tertiary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--accent-primary)'
            }}>
              <UserCheck size={18} color="var(--accent-primary)" />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                {user.name}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                Role: {user.role}
              </div>
            </div>
          </div>

          <button 
            onClick={logout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'none',
              border: 'none',
              color: 'var(--color-danger)',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.9rem',
              padding: '0.5rem 0',
              textAlign: 'left'
            }}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      )}

      <style>{`
        .sidebar-link:hover {
          background-color: var(--bg-tertiary);
          color: var(--text-primary);
          padding-left: 1.5rem;
        }
        @media (max-width: 1024px) {
          .sidebar-desktop { display: none !important; }
        }
      `}</style>
    </aside>
  );
};
