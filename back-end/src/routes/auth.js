const express = require("express");
const { isAdminCredentials } = require("../auth/credentials");
const {
  TOKEN_COOKIE_NAME,
  signAdminToken,
  verifyAdminToken,
  cookieOptions,
} = require("../auth/jwt");

const router = express.Router();

router.post("/login", (req, res) => {
  const { email, password } = req.body ?? {};
  if (!isAdminCredentials(email, password)) {
    return res.status(401).json({ erro: "Credenciais inválidas." });
  }
  const token = signAdminToken();
  res.cookie(TOKEN_COOKIE_NAME, token, cookieOptions());
  return res.json({ role: "admin" });
});

router.post("/logout", (_req, res) => {
  res.clearCookie(TOKEN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return res.json({ ok: true });
});

router.get("/me", (req, res) => {
  const token = req.cookies?.[TOKEN_COOKIE_NAME];
  if (!token) {
    return res.json({ role: "guest" });
  }
  try {
    verifyAdminToken(token);
    return res.json({ role: "admin" });
  } catch {
    return res.json({ role: "guest" });
  }
});

module.exports = router;
