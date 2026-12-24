import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { api, getApiErrorMessage } from '../services/api.js';
import { Icon } from '../components/UI.jsx';
import { useToast } from '../components/ToastProvider.jsx';

const navigation = [
  {
    label: 'WORKSPACE',
    links: [
      { to: '/', title: 'Overview', icon: 'overview', end: true },
      { to: '/domains', title: 'Domains', icon: 'domains' },
      { to: '/certificates', title: 'Certificates', icon: 'certificate' },
      { to: '/inspector', title: 'SSL inspector', icon: 'inspect' },
    ],
  },
  {
    label: 'MONITORING',
    links: [
      { to: '/drift', title: 'Drift monitor', icon: 'drift' },
      { to: '/alerts', title: 'Alerts', icon: 'alerts' },
      { to: '/runway', title: 'Expiry runway', icon: 'runway' },
    ],
  },
  {
    label: 'LIFECYCLE & DELIVERY',
    links: [
      { to: '/renewals', title: 'Renewal history', icon: 'renewals' },
      { to: '/gate', title: 'Deployment gate', icon: 'gate' },
    ],
  },
];

const pageTitles = {
  '/': 'Overview',
  '/domains': 'Domains',
  '/certificates': 'Certificates',
  '/inspector': 'SSL inspector',
  '/drift': 'Drift monitor',
  '/alerts': 'Alerts',
  '/runway': 'Expiry runway',
  '/renewals': 'Renewal history',
  '/gate': 'Deployment gate',
};

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 34 34" fill="none">
        <path d="M17 3 28 7v9c0 7-4.6 12-11 15C10.6 28 6 23 6 16V7l11-4Z" />
        <path d="m11.5 16.5 3.5 3.5 7.5-8" />
        <path d="M17 8v3" />
      </svg>
    </span>
  );
}

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [connection, setConnection] = useState('checking');
  const [alertCount, setAlertCount] = useState(null);
  const mobileMenuButton = useRef(null);
  const sidebar = useRef(null);
  const location = useLocation();
  const notify = useToast();
  const title = pageTitles[location.pathname] || 'CertGuard';

  const refreshAlerts = useCallback(async () => {
    try {
      const result = await api.alerts();
      setAlertCount(result.data.length);
    } catch (error) {
      setAlertCount(null);
      notify(getApiErrorMessage(error), 'error');
    }
  }, [notify]);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        await api.health();
        try {
          await api.ready();
          if (active) setConnection('ready');
        } catch (error) {
          if (!active) return;
          if (error?.response?.status === 429) setConnection('rate-limited');
          else if (error?.response?.status === 503) setConnection('database-down');
          else setConnection(error?.response ? 'api-error' : 'offline');
        }
      } catch (error) {
        if (active) setConnection(error?.response?.status === 429 ? 'rate-limited' : error?.response ? 'api-error' : 'offline');
      }
    };

    check();
    const timer = window.setInterval(check, 45000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const firstLink = sidebar.current?.querySelector('a[href]');
    const focusDelay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
    const focusTimer = window.setTimeout(() => firstLink?.focus(), focusDelay);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileOpen(false);
        mobileMenuButton.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = [...(sidebar.current?.querySelectorAll('a[href], button:not([disabled])') || [])]
        .filter((element) => element.getClientRects().length);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!sidebar.current?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    refreshAlerts();
    const onRefresh = () => refreshAlerts();
    window.addEventListener('certguard:refresh', onRefresh);
    return () => window.removeEventListener('certguard:refresh', onRefresh);
  }, [refreshAlerts]);

  useEffect(() => {
    if (!mobileOpen) return;
    setMobileOpen(false);
    mobileMenuButton.current?.focus();
  }, [location.pathname]);

  const connectionText = useMemo(() => ({
    checking: 'Checking services',
    ready: 'All systems ready',
    'database-down': 'Database unavailable',
    'rate-limited': 'API rate limited',
    'api-error': 'API health check failed',
    offline: 'Backend unreachable',
  }[connection]), [connection]);
  const closeMobileNavigation = () => {
    setMobileOpen(false);
    mobileMenuButton.current?.focus();
  };

  return (
    <div className="app-frame">
      {mobileOpen && <button className="mobile-scrim" aria-label="Dismiss navigation overlay" onClick={closeMobileNavigation} />}
      <aside
        id="primary-navigation"
        ref={sidebar}
        className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}
        role={mobileOpen ? 'dialog' : undefined}
        aria-label={mobileOpen ? 'Main navigation' : undefined}
        aria-modal={mobileOpen ? 'true' : undefined}
      >
        <NavLink to="/" className="brand" aria-label="CertGuard overview">
          <BrandMark />
          <span>certguard<span className="brand-period">.</span></span>
        </NavLink>
        <button type="button" className="icon-button mobile-nav-close" aria-label="Close navigation" onClick={closeMobileNavigation}>
          <Icon name="close" />
        </button>
        <div className="sidebar-rule" />
        <nav aria-label="Main navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-label">{group.label}</p>
              {group.links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}
                  aria-label={item.title}
                  title={item.title}
                >
                  <Icon name={item.icon} size={17} />
                  <span>{item.title}</span>
                  {item.to === '/alerts' && alertCount > 0 && <span className="nav-count">{alertCount}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className={`connection-dot connection-${connection}`} />
          <div><strong>{connectionText}</strong><span>API and database</span></div>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <button
            ref={mobileMenuButton}
            className="icon-button mobile-menu"
            aria-label="Open navigation"
            aria-controls="primary-navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            <Icon name="menu" />
          </button>
          <div className="topbar-title"><span>CertGuard</span><Icon name="arrow" size={13} /><strong>{title}</strong></div>
          <div className="topbar-actions">
            <NavLink to="/alerts" className="top-alert-link" aria-label={`${alertCount ?? 'Unavailable'} active alerts`}>
              <Icon name="alerts" />
              <span>Alerts</span>
              <b>{alertCount ?? '—'}</b>
            </NavLink>
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
        <footer className="workspace-footer">
          <span>Know what expires. Understand what changes.</span>
          <span className="mono">CERTGUARD / LIFECYCLE INTELLIGENCE</span>
        </footer>
      </main>
    </div>
  );
}
