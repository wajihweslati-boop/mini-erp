const db = require('../config/db');
const Invoice = require('../models/invoiceModel');
const { checkAccess } = require('../utils/accessControl');

async function resolveInvoiceAttributes(req) {
  const invoice = await Invoice.getById(req.params.id, req.user.companyId);

  if (!invoice) {
    return null;
  }

  let department = invoice.department || null;

  if (!department && invoice.createdBy) {
    try {
      const [users] = await db.query(
        'SELECT department FROM users WHERE id = ? LIMIT 1',
        [invoice.createdBy]
      );
      department = users[0]?.department || null;
    } catch (_error) {
      department = null;
    }
  }

  return {
    id: invoice.id,
    ownerId: invoice.createdBy,
    department,
    raw: invoice
  };
}

exports.resolveInvoiceAttributes = resolveInvoiceAttributes;

async function resolveQuoteAttributes(req) {
  const [quotes] = await db.query(
    'SELECT id, createdBy FROM quotes WHERE id = ? AND companyId = ? LIMIT 1',
    [req.params.id, req.user.companyId]
  );

  const quote = quotes[0];
  if (!quote) {
    return null;
  }

  let department = null;
  if (quote.createdBy) {
    try {
      const [users] = await db.query(
        'SELECT department FROM users WHERE id = ? LIMIT 1',
        [quote.createdBy]
      );
      department = users[0]?.department || null;
    } catch (_error) {
      department = null;
    }
  }

  return {
    id: quote.id,
    ownerId: quote.createdBy,
    department,
    raw: quote
  };
}

exports.resolveQuoteAttributes = resolveQuoteAttributes;

async function resolveAvoirAttributes(req) {
  const [avoirs] = await db.query(
    'SELECT id, created_by FROM avoirs WHERE id = ? AND companyId = ? LIMIT 1',
    [req.params.id, req.user.companyId]
  );

  const avoir = avoirs[0];
  if (!avoir) {
    return null;
  }

  let department = null;
  if (avoir.created_by) {
    try {
      const [users] = await db.query(
        'SELECT department FROM users WHERE id = ? LIMIT 1',
        [avoir.created_by]
      );
      department = users[0]?.department || null;
    } catch (_error) {
      department = null;
    }
  }

  return {
    id: avoir.id,
    ownerId: avoir.created_by,
    department,
    raw: avoir
  };
}

exports.resolveAvoirAttributes = resolveAvoirAttributes;

async function resolveUserAttributes(req) {
  let users;

  try {
    [users] = await db.query(
      'SELECT id, companyId, department, role FROM users WHERE id = ? LIMIT 1',
      [req.params.id]
    );
  } catch (_error) {
    [users] = await db.query(
      'SELECT id, companyId, role FROM users WHERE id = ? LIMIT 1',
      [req.params.id]
    );
  }

  const userRecord = users[0];
  if (!userRecord) {
    return null;
  }

  if (req.user.role !== 'admin' && Number(userRecord.companyId) !== Number(req.user.companyId)) {
    return null;
  }

  return {
    id: userRecord.id,
    ownerId: userRecord.id,
    department: userRecord.department || null,
    targetRole: userRecord.role || null,
    raw: userRecord
  };
}

exports.resolveUserAttributes = resolveUserAttributes;

exports.checkABAC = (action, resource, options = {}) => {
  return async (req, res, next) => {
    try {
      let attributes = {
        ownerId: req.body?.ownerId,
        department: req.body?.department,
        requestedRole: req.body?.role
      };

      if (!attributes.department && action === 'create') {
        attributes.department = req.user?.department || null;
      }

      if (typeof options.resolveResource === 'function') {
        const resolved = await options.resolveResource(req);

        if (!resolved) {
          return res.status(404).json({
            success: false,
            message: 'Ressource non trouvee'
          });
        }

        attributes = {
          ...attributes,
          ...resolved
        };

        if (resolved.raw) {
          req.resource = resolved.raw;
        }
      }

      const environment = {
        time: new Date(),
        location: req.headers['x-user-location'] || req.ip || null
      };

      const decision = checkAccess({
        user: req.user,
        action,
        resource,
        resourceAttributes: attributes,
        environment,
        scope: 'abac'
      });

      if (!decision.allowed) {
        return res.status(403).json({
          success: false,
          message: `ABAC: acces refuse (${decision.reason})`
        });
      }

      return next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  };
};
