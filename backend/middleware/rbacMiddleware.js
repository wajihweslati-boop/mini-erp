const { checkAccess } = require('../utils/accessControl');

exports.checkRBAC = (action, resource) => {
  return (req, res, next) => {
    const decision = checkAccess({
      user: req.user,
      action,
      resource,
      scope: 'rbac'
    });

    if (!decision.allowed) {
      return res.status(403).json({
        success: false,
        message: `RBAC: action '${action}' non autorisee sur '${resource}'`
      });
    }

    return next();
  };
};
