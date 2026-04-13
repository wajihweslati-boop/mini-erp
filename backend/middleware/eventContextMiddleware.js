function getRequestIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return String(forwarded).split(',')[0].trim();
  }

  return req.ip || req.socket?.remoteAddress || null;
}

function eventContextMiddleware(req, _res, next) {
  req.eventContext = {
    get userId() {
      return req.user?.id || null;
    },
    get companyId() {
      return req.user?.companyId || null;
    },
    ip: getRequestIp(req),
    source: 'http',
    io: req.app?.get('io') || null
  };

  next();
}

module.exports = {
  eventContextMiddleware,
  getRequestIp
};
