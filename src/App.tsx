import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/app-shell";
import { RouteErrorBoundary } from "./components/route-error-boundary";

const DashboardPage = lazy(() => import("./pages/dashboard"));
const OrdersPage = lazy(() => import("./pages/orders"));
const TrackerPage = lazy(() => import("./pages/tracker"));
const NewPage = lazy(() => import("./pages/new"));
const AnalyticsPage = lazy(() => import("./pages/analytics"));
const EmployeesPage = lazy(() => import("./pages/employees"));
const MailPage = lazy(() => import("./pages/mail"));
const ChatPage = lazy(() => import("./pages/chat"));
const CrmPage = lazy(() => import("./pages/crm"));
const FinancesPage = lazy(() => import("./pages/finances"));
const BillingPage = lazy(() => import("./pages/billing"));
const AuthPage = lazy(() => import("./pages/auth"));
const MarketingPage = lazy(() => import("./pages/marketing"));
const KitPage = lazy(() => import("./pages/kit"));
const SettingsPage = lazy(() => import("./pages/settings"));
const HelpPage = lazy(() => import("./pages/help"));
const NotFoundPage = lazy(() => import("./pages/not-found"));

function RouteFallback() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-9 w-56 animate-pulse rounded-xl bg-surface-secondary" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface-secondary" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl bg-surface-secondary" />
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <AppShell>
      {/* Keyed by pathname so navigating away from a broken route clears the error. */}
      <RouteErrorBoundary resetKey={pathname}>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/tracker" element={<TrackerPage />} />
          <Route path="/new" element={<NewPage />} />
          <Route path="/mail" element={<Navigate to="/mail/inbox" replace />} />
          <Route path="/mail/:folder" element={<MailPage />} />
          <Route path="/mail/:folder/:threadId" element={<MailPage />} />
          <Route path="/chat" element={<Navigate to="/chat/assistant-showcase" replace />} />
          <Route path="/chat/library" element={<ChatPage view="library" />} />
          <Route path="/chat/explore" element={<ChatPage view="explore" />} />
          <Route path="/chat/:threadId" element={<ChatPage />} />
          <Route path="/crm" element={<CrmPage view="pipeline" />} />
          <Route path="/crm/deals" element={<CrmPage view="deals" />} />
          <Route path="/crm/contacts" element={<CrmPage view="contacts" />} />
          <Route path="/crm/accounts" element={<CrmPage view="accounts" />} />
          <Route path="/finances" element={<FinancesPage />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/marketing" element={<MarketingPage />} />
          <Route path="/kit" element={<KitPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      </RouteErrorBoundary>
    </AppShell>
  );
}
