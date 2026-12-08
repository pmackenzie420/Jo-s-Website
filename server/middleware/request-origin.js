// CORS controls response access, not whether a browser can submit a request.
// Enforce trusted origins before any cookie-authenticated mutation runs.
const createRequestOriginGuard = (isAllowedOrigin) => (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (origin ? !isAllowedOrigin(origin) : req.get('sec-fetch-site') === 'cross-site') {
        return res.status(403).json({ error: 'Request origin not allowed' });
    }
    return next();
};

module.exports = { createRequestOriginGuard };
