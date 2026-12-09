import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';

import Login from './auth/Login';
import ProtectedRoute from './auth/protected-route';
import ProtectedAdminRoute from './auth/ProtectedAdminRoute';
import NavBar from './components/NavBar';
import './App.css';
import { useAuth0 } from "@auth0/auth0-react";
import { useEffect, lazy, Suspense } from 'react';
import ContactForm from './components/Contact';
import SystemPrompts from './components/PromptEditor';
import UsageReport from './components/UsageReport';
import { FollowUpProvider, useFollowUpFeature } from './context/FollowUpContext';
import { WhatsAppProvider, useWhatsAppFeature } from './context/WhatsAppContext';

const FollowUpRouteGuard = ({ children }) => {
  const { followUpEnabled, followUpLoading } = useFollowUpFeature();
  if (followUpLoading) return <div>Loading...</div>;
  if (!followUpEnabled) return <Navigate to="/" replace />;
  return children;
};

const WhatsAppRouteGuard = ({ children }) => {
  const { whatsappEnabled, whatsappLoading } = useWhatsAppFeature();
  if (whatsappLoading) return <div>Loading...</div>;
  if (!whatsappEnabled) return <Navigate to="/" replace />;
  return children;
};

function App() {
  const { isAuthenticated, isLoading, loginWithRedirect, user, logout } = useAuth0();
  const Dashboard = lazy(() => import('./components/Dashboard'));
  const CallList = lazy(() => import('./components/CallList'));
  const CallDetail = lazy(() => import('./components/CallDetail'));
  const NewCall = lazy(() => import('./components/NewCall'));
  const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
  const FollowUpPage = lazy(() => import('./components/FollowUpPage'));
  const WhatsAppDashboard = lazy(() => import('./components/WhatsAppDashboard'));
  const ALLOWED_EMAILS = (process.env.REACT_APP_ALLOWED_EMAILS || "")
    .split(",")
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      loginWithRedirect();
    }
    // If authenticated but email is not allowed, log out
    if (
      !isLoading &&
      isAuthenticated &&
      user &&
      !ALLOWED_EMAILS.includes((user.email || "").toLowerCase())
    ) {
      logout({ returnTo: window.location.origin });
    }
  }, [isLoading, isAuthenticated, loginWithRedirect, user, logout]);

  // Optionally, show a message if not allowed
  if (
    isAuthenticated &&
    user &&
    !ALLOWED_EMAILS.includes((user.email || "").toLowerCase())
  ) {
    alert("Not Authorized -- Your email is not allowed to access this application.")
  }
  return (

    <FollowUpProvider>
      <WhatsAppProvider>
      <Suspense fallback={<div>Loading...</div>}>
        <Router>
          <div className="app-container">
            <Routes>
              <Route path="/login" element={<Login />} />

              <Route path="/" element={
                <ProtectedRoute>
                  <NavBar />
                  <main className="app-content">
                    <Dashboard />
                  </main>
                </ProtectedRoute>
              } />

              <Route path="/admin" element={
                <ProtectedAdminRoute>
                  <NavBar />
                  <main className="app-content">
                    <AdminDashboard />
                  </main>
                </ProtectedAdminRoute>
              } />

              <Route path="/calls" element={
                <ProtectedRoute>
                  <NavBar />
                  <main className="app-content">
                    <CallList />
                  </main>
                </ProtectedRoute>
              } />

              <Route path="/calls/:id" element={
                <ProtectedRoute>
                  <NavBar />
                  <main className="app-content">
                    <CallDetail />
                  </main>
                </ProtectedRoute>
              } />

              <Route path="/calls/new" element={
                <ProtectedRoute>
                  <NavBar />
                  <main className="app-content">
                    <NewCall />
                  </main>
                </ProtectedRoute>
              } />


              <Route path="/PromptEditor" element={
                <ProtectedRoute>
                  <NavBar />
                  <main className="app-content">
                    <SystemPrompts />
                  </main>
                </ProtectedRoute>
              } />

              <Route path="/UsageReport" element={
                <ProtectedRoute>
                  <NavBar />
                  <main className="app-content">
                    <UsageReport />
                  </main>
                </ProtectedRoute>
              } />

              <Route path="/followups" element={
                <ProtectedRoute>
                  <FollowUpRouteGuard>
                    <NavBar />
                    <main className="app-content">
                      <FollowUpPage />
                    </main>
                  </FollowUpRouteGuard>
                </ProtectedRoute>
              } />

              <Route path="/whatsapp" element={
                <ProtectedRoute>
                  <WhatsAppRouteGuard>
                    <NavBar />
                    <main className="app-content">
                      <WhatsAppDashboard />
                    </main>
                  </WhatsAppRouteGuard>
                </ProtectedRoute>
              } />

              <Route path="/contact" element={
                <ProtectedRoute>
                  <NavBar />
                  <main className="app-content">
                    <ContactForm />
                  </main>
                </ProtectedRoute>
              }></Route>

              {/* Redirect to login if no match */}
              {/* <Route path="*" element={<Navigate to="/login" />} /> */}
            </Routes>

            <footer className="app-footer">
              <p>© 2025 Call Management System <Link to="/contact" style={{ marginLeft: 10, color: "#1c7895", textDecoration: "underline" }}>
                צור קשר
              </Link></p>

            </footer>
          </div>
        </Router>
      </Suspense>
      </WhatsAppProvider>
    </FollowUpProvider>
  );
}

export default App;