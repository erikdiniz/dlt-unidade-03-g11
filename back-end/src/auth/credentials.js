function isAdminCredentials(email, password) {
  const expectedEmail = process.env.ADMIN_EMAIL;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedEmail || !expectedPassword) return false;
  if (!email || !password || typeof email !== "string" || typeof password !== "string") {
    return false;
  }
  return email === expectedEmail && password === expectedPassword;
}

module.exports = { isAdminCredentials };
