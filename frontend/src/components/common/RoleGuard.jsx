import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const normalizeRole = (role) => {
  if (role === 'commercial') {
    return 'user';
  }
  return role;
};

const RoleGuard = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const normalizedAllowedRoles = (allowedRoles || []).map((role) => normalizeRole(role));
  const userRole = normalizeRole(user.role || 'user');

  // Vérifier si le rôle de l'utilisateur est autorisé
  if (normalizedAllowedRoles.includes(userRole)) {
    return children;
  }

  // Sinon, rediriger vers une page d'accès refusé ou dashboard
  return <Navigate to="/dashboard" replace />;
};

export default RoleGuard;