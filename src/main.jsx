import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './lib/auth';
import Landing from './pages/Landing';
import Pass from './pages/Pass';
import Verify from './pages/Verify';
import NotFound from './pages/NotFound';
import AdminLayout from './pages/admin/AdminLayout';
import Overview from './pages/admin/Overview';
import DoorScanner from './pages/admin/DoorScanner';
import AccessKeys from './pages/admin/AccessKeys';
import EventSettings from './pages/admin/EventSettings';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-xl flex-col justify-center px-6">
        <h1 className="font-narrow text-4xl font-bold text-cream">Something broke on this page</h1>
        <p className="mt-3 text-lg text-mist">Reload to try again. Your pass is saved to your account, so nothing is lost.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn btn-cream mt-6 self-start">
          Reload
        </button>
      </div>
    );
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/pass" element={<Pass />} />
            <Route path="/verify-ticket/:ticketId" element={<Verify />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Overview />} />
              <Route path="door" element={<DoorScanner />} />
              <Route path="keys" element={<AccessKeys />} />
              <Route path="event" element={<EventSettings />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>,
);
