const {
  TOKEN_COOKIE_NAME,
  verifyAdminToken,
} = require("../auth/jwt");

function requireAdmin(req, res, next) {
  const token = req.cookies?.[TOKEN_COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ erro: "Não autorizado." });
  }
  try {
    req.user = verifyAdminToken(token);
    return next();
  } catch {
    return res.status(401).json({ erro: "Não autorizado." });
  }
}

module.exports = requireAdmin;
