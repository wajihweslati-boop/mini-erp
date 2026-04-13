const { publishEvent } = require('./eventBus');

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return String(forwarded).split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || null;
}

function buildEventContext(req, overrides = {}) {
  const base = req?.eventContext || {};

  return {
    userId: overrides.userId !== undefined ? overrides.userId : (base.userId || req?.user?.id || null),
    companyId: overrides.companyId !== undefined ? overrides.companyId : (base.companyId || req?.user?.companyId || null),
    ip: overrides.ip !== undefined ? overrides.ip : (base.ip || getClientIp(req) || 'system'),
    source: overrides.source || base.source || 'http',
    io: overrides.io || base.io || req?.app?.get('io') || null
  };
}

async function publishFromRequest(req, eventName, payload = {}, overrides = {}) {
  const context = buildEventContext(req, overrides);

  return publishEvent(eventName, {
    context,
    ...payload
  });
}

async function publishSystemEvent(eventName, payload = {}, contextOverrides = {}) {
  return publishEvent(eventName, {
    context: {
      userId: contextOverrides.userId ?? null,
      companyId: contextOverrides.companyId ?? null,
      ip: contextOverrides.ip || 'system',
      source: contextOverrides.source || 'system',
      io: contextOverrides.io || null
    },
    ...payload
  });
}

module.exports = {
  buildEventContext,
  publishFromRequest,
  publishSystemEvent
};
