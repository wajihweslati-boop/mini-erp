// frontend/src/App.js
import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import './i18n';
import RoleGuard from './components/common/RoleGuard';

import './App.css';

const Layout = lazy(() => import('./components/layout/Layout'));
const Login = lazy(() => import('./pages/login/Login'));
const Register = lazy(() => import('./pages/register/Register'));
const ResetPassword = lazy(() => import('./pages/resetPassword/ResetPassword'));
const RequestReset = lazy(() => import('./pages/requestReset/RequestReset'));
const VerifyOtp = lazy(() => import('./pages/requestReset/VerifyOtp'));
const NewPassword = lazy(() => import('./pages/requestReset/NewPassword'));
const CompanySelect = lazy(() => import('./pages/companySelect/CompanySelect'));
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard'));
const MonEntreprise = lazy(() => import('./pages/monEntreprise/MonEntreprise'));
const Clients = lazy(() => import('./pages/clients/Clients'));
const Products = lazy(() => import('./pages/products/Products'));
const Invoices = lazy(() => import('./pages/invoices/Invoices'));
const InvoiceCreate = lazy(() => import('./pages/invoiceCreate/InvoiceCreate'));
const Payment = lazy(() => import('./pages/payment/Payment'));
const PaymentPublic = lazy(() => import('./pages/payment/PaymentNew'));
const Quotes = lazy(() => import('./pages/quotes/Quotes'));
const QuoteCreate = lazy(() => import('./pages/quoteCreate/QuoteCreate'));
const Avoirs = lazy(() => import('./pages/avoirs/Avoirs'));
const AvoirCreate = lazy(() => import('./pages/avoirCreate/AvoirCreate'));
const SearchPage = lazy(() => import('./pages/search/SearchPage'));
const Profile = lazy(() => import('./pages/profile/Profile'));
const Settings = lazy(() => import('./pages/settings/Settings'));
const NotificationsPage = lazy(() => import('./pages/notifications/NotificationsPage'));
const StockMovements = lazy(() => import('./pages/stock/StockMovements'));
const AuditPage = lazy(() => import('./pages/audit/AuditPage'));
const Users = lazy(() => import('./pages/users/Users'));
const Subscriptions = lazy(() => import('./pages/subscriptions/Subscriptions'));
const VatManagement = lazy(() => import('./pages/vatManagement/VatManagement'));
const RiskDashboard = lazy(() => import('./pages/risk/RiskDashboard'));

const isAuthenticated = () => {
  return localStorage.getItem('token') !== null;
};

const hasCompanySelected = () => {
  return localStorage.getItem('currentCompany') !== null;
};

const ProtectedRoute = ({ children }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  if (!hasCompanySelected()) {
    return <Navigate to="/select-company" replace />;
  }
  return children;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <NotificationProvider>
            <LanguageProvider>
              <BrowserRouter>
                <Suspense fallback={<div style={{ padding: '1rem' }}>Chargement...</div>}>
                  <Routes>
                {/* Routes publiques (sans authentification) */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/request-reset" element={<RequestReset />} />
                <Route path="/verify-otp" element={<VerifyOtp />} />
                <Route path="/new-password" element={<NewPassword />} />
                <Route path="/pay/:token" element={<PaymentPublic />} />
                
                {/* Page de sélection d'entreprise (authentifié mais pas d'entreprise) */}
                <Route 
                  path="/select-company" 
                  element={
                    isAuthenticated() ? <CompanySelect /> : <Navigate to="/login" replace />
                  } 
                />
                
                {/* Routes protégées (authentification + entreprise sélectionnée) */}
                <Route path="/" element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }>
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="mon-entreprise" element={
                    <RoleGuard allowedRoles={['admin', 'manager']}>
                      <MonEntreprise />
                    </RoleGuard>
                  } />
                  <Route path="clients" element={
                    <RoleGuard allowedRoles={['admin', 'manager']}>
                      <Clients />
                    </RoleGuard>
                  } />
                  <Route path="products" element={
                    <RoleGuard allowedRoles={['admin', 'manager']}>
                      <Products />
                    </RoleGuard>
                  } />
                  <Route path="invoices" element={<Invoices />} />
                  <Route path="invoice-create" element={<InvoiceCreate />} />
                  <Route path="payment/:invoiceId" element={<Payment />} />
                   <Route path="quotes" element={<Quotes />} />
                   <Route path="quote-create" element={<QuoteCreate />} />
                   <Route path="avoirs" element={<Avoirs />} />
                   <Route path="avoir-create" element={
                     <RoleGuard allowedRoles={['admin', 'manager']}>
                       <AvoirCreate />
                     </RoleGuard>
                   } />
                   <Route path="risk" element={
                     <RoleGuard allowedRoles={['admin', 'manager']}>
                       <RiskDashboard />
                     </RoleGuard>
                   } />
                   <Route path="search" element={<SearchPage />} />
                  <Route path="profile" element={<Profile />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="stock-movements" element={
                    <RoleGuard allowedRoles={['admin', 'manager']}>
                      <StockMovements />
                    </RoleGuard>
                  } />
                  <Route path="audit" element={
                    <RoleGuard allowedRoles={['admin']}>
                      <AuditPage />
                    </RoleGuard>
                  } />

                  {/* Route admin uniquement */}
                  <Route 
                    path="users" 
                    element={
                      <RoleGuard allowedRoles={['admin']}>
                        <Users />
                      </RoleGuard>
                    }
                   />
                   <Route path="subscriptions" element={
                     <RoleGuard allowedRoles={['admin', 'manager']}>
                       <Subscriptions />
                     </RoleGuard>
                   } />
                   <Route path="vat-management" element={
                     <RoleGuard allowedRoles={['admin']}>
                       <VatManagement />
                     </RoleGuard>
                   } />
                   </Route>
                </Routes>
                </Suspense>
              </BrowserRouter>
            </LanguageProvider>
          </NotificationProvider>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;



