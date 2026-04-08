// Vérifier si l'utilisateur est Admin
exports.isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Rôle administrateur requis.' 
    });
  }
};

// Vérifier si l'utilisateur est Admin ou Manager
exports.isAdminOrManager = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'manager')) {
    next();
  } else {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Rôle administrateur ou manager requis.' 
    });
  }
};

// Vérifier si l'utilisateur a accès à une ressource (lui-même ou admin)
exports.canAccessUser = (req, res, next) => {
  const userId = parseInt(req.params.id);
  
  if (req.user.role === 'admin' || req.user.id === userId) {
    next();
  } else {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Vous ne pouvez modifier que votre propre compte.' 
    });
  }
};

// Middleware pour vérifier les permissions sur les actions critiques
exports.canDelete = (req, res, next) => {
  if (req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seul un administrateur peut supprimer.' 
    });
  }
};

exports.canCreate = (req, res, next) => {
  if (req.user.role === 'admin' || req.user.role === 'manager') {
    next();
  } else {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Vous n\'avez pas les droits de création.' 
    });
  }
};

exports.canEdit = (req, res, next) => {
  if (req.user.role === 'admin' || req.user.role === 'manager') {
    next();
  } else {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Vous n\'avez pas les droits de modification.' 
    });
  }
};