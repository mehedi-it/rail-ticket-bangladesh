import React, { Suspense, lazy, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { I18nProvider, useI18n } from './i18n';
import { AuthProvider, useAuth, STAFF_ADMIN_ROLES, getDashboardRouteForRole } from './auth';
import { TopHeader, Footer } from './components/HeaderFooter';
import { ServerSetupPage } from './components/ServerSetupPage';
import { isNativeApp, getStoredApiUrl } from '@rail-bd/core-rules';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const SearchResultsPage = lazy(() => import('./pages/SearchResultsPage').then((m) => ({ default: m.SearchResultsPage })));
const SeatSelectionPage = lazy(() => import('./pages/SeatSelectionPage').then((m) => ({ default: m.SeatSelectionPage })));
const PassengerVerificationPage = lazy(() => import('./pages/PassengerVerificationPage').then((m) => ({ default: m.PassengerVerificationPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const TicketViewPage = lazy(() => import('./pages/TicketViewPage').then((m) => ({ default: m.TicketViewPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const RegistrationPage = lazy(() => import('./pages/RegistrationPage').then((m) => ({ default: m.RegistrationPage })));
const WaitingRoomPage = lazy(() => import('./pages/WaitingRoomPage').then((m) => ({ default: m.WaitingRoomPage })));
const VerifyTicketPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.VerifyTicketPage })));
const RefundPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.RefundPage })));
const NoticesPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.NoticesPage })));
const HelpPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.HelpPage })));
const ContactPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.ContactPage })));
const DemoInboxPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.DemoInboxPage })));
const LoginPage = lazy(() => import('./pages/PublicInfoPages').then((m) => ({ default: m.LoginPage })));
const AdminConsoleApp = lazy(() => import('../../admin-console/src/App').then((m) => ({ default: m.App })));
const InspectorApp = lazy(() => import('../../inspector-app/src/App').then((m) => ({ default: m.App })));

const RoleGuard: React.FC<{ allowedRoles: readonly string[]; children: React.ReactElement }> = ({
  allowedRoles,
  children,
}) => {
  const { activeRole } = useAuth();
  if (!activeRole) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(activeRole)) {
    return <Navigate to={getDashboardRouteForRole(activeRole)} replace />;
  }
  return children;
};

const PassengerDashboardRoute: React.FC = () => {
  const { activeRole } = useAuth();
  if (activeRole && activeRole !== 'PASSENGER') {
    return <Navigate to={getDashboardRouteForRole(activeRole)} replace />;
  }
  return <DashboardPage />;
};

const RouteFallback: React.FC = () => {
  const { t } = useI18n();
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 p-8 text-gray-600">
      <div className="w-8 h-8 border-4 border-gray-200 border-t-[#006A4E] rounded-full animate-spin" />
      <p className="text-sm font-medium">{t('processing_msg')}</p>
    </div>
  );
};

export const App: React.FC = () => {
  const [setupComplete, setSetupComplete] = useState(false);
  const shouldShowSetup = isNativeApp() && !getStoredApiUrl();

  return (
    <I18nProvider>
      <AuthProvider>
        {shouldShowSetup && !setupComplete ? (
          <ServerSetupPage onComplete={() => setSetupComplete(true)} />
        ) : (
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-white text-gray-900">
              <TopHeader />
              <main className="flex-1">
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/search" element={<SearchResultsPage />} />
                    <Route path="/book/seats" element={<SeatSelectionPage />} />
                    <Route path="/book/passengers" element={<PassengerVerificationPage />} />
                    <Route path="/book/checkout" element={<CheckoutPage />} />
                    <Route path="/ticket/:pnr" element={<TicketViewPage />} />
                    <Route path="/dashboard" element={<PassengerDashboardRoute />} />
                    <Route
                      path="/admin/*"
                      element={
                        <RoleGuard allowedRoles={STAFF_ADMIN_ROLES}>
                          <AdminConsoleApp embedded />
                        </RoleGuard>
                      }
                    />
                    <Route
                      path="/inspector/*"
                      element={
                        <RoleGuard allowedRoles={['TICKET_CHECKER']}>
                          <InspectorApp embedded />
                        </RoleGuard>
                      }
                    />
                    <Route path="/verify" element={<VerifyTicketPage />} />
                    <Route path="/refund" element={<RefundPage />} />
                    <Route path="/notices" element={<NoticesPage />} />
                    <Route path="/help" element={<HelpPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/inbox" element={<DemoInboxPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegistrationPage />} />
                    <Route path="/waiting-room" element={<WaitingRoomPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        )}
      </AuthProvider>
    </I18nProvider>
  );
};
