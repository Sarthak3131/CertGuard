import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './layouts/AppShell.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import DomainsPage from './pages/DomainsPage.jsx';
import CertificatesPage from './pages/CertificatesPage.jsx';
import InspectorPage from './pages/InspectorPage.jsx';
import DriftPage from './pages/DriftPage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import RunwayPage from './pages/RunwayPage.jsx';
import RenewalsPage from './pages/RenewalsPage.jsx';
import GatePage from './pages/GatePage.jsx';
import { ToastProvider } from './components/ToastProvider.jsx';

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<OverviewPage />} />
          <Route path="domains" element={<DomainsPage />} />
          <Route path="certificates" element={<CertificatesPage />} />
          <Route path="inspector" element={<InspectorPage />} />
          <Route path="drift" element={<DriftPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="runway" element={<RunwayPage />} />
          <Route path="renewals" element={<RenewalsPage />} />
          <Route path="gate" element={<GatePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
