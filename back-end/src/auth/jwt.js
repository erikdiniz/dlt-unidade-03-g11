const jwt = require("jsonwebtoken");

const TOKEN_COOKIE_NAME = "spdi_token";
const TOKEN_MAX_AGE_MS = 8 * 60 * 60 * 1000;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET não configurado.");
  }
  return secret;
}

function signAdminToken() {
  return jwt.sign({ role: "admin" }, getJwtSecret(), {
    expiresIn: "8h",
  });
}

function verifyAdminToken(token) {
  const payload = jwt.verify(token, getJwtSecret());
  if (!payload || payload.role !== "admin") {
    throw new Error("Token inválido.");
  }
  return { role: "admin" };
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TOKEN_MAX_AGE_MS,
    path: "/",
  };
}

module.exports = {
  TOKEN_COOKIE_NAME,
  TOKEN_MAX_AGE_MS,
  signAdminToken,
  verifyAdminToken,
  cookieOptions,
};
