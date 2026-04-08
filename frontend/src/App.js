// frontend/src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import './i18n';
import Profile from './pages/profile/Profile';
import Settings from './pages/settings/Settings';
import NotificationsPage from './pages/notifications/NotificationsPage';
import Quotes from './pages/quotes/Quotes';
import QuoteCreate from './pages/quoteCreate/QuoteCreate';
import Payment from './pages/payment/Payment';
import StockMovements from './pages/stock/StockMovements';
import AuditPage from './pages/audit/AuditPage';
import SearchPage from './pages/search/SearchPage';
import RequestReset from './pages/requestReset/RequestReset';
import VerifyOtp from './pages/requestReset/VerifyOtp';
import NewPassword from './pages/requestReset/NewPassword';
import Layout from './components/layout/Layout';
import Login from './pages/login/Login';
import Register from './pages/register/Register';
import CompanySelect from './pages/companySelect/CompanySelect';
import Dashboard from './pages/dashboard/Dashboard';
import MonEntreprise from './pages/monEntreprise/MonEntreprise';
import Clients from './pages/clients/Clients';
import Products from './pages/products/Products';
import Invoices from './pages/invoices/Invoices';
import InvoiceCreate from './pages/invoiceCreate/InvoiceCreate';
import Users from './pages/users/Users';
import RoleGuard from './components/common/RoleGuard';
import ResetPassword from './pages/resetPassword/ResetPassword';

import './App.css';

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
        <LanguageProvider>
          <BrowserRouter>
            <Routes>
              {/* Routes publiques (sans authentification) */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/request-reset" element={<RequestReset />} />
              <Route path="/verify-otp" element={<VerifyOtp />} />
              <Route path="/new-password" element={<NewPassword />} />
              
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
              </Route>
            </Routes>
          </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
