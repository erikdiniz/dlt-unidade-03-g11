const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { isAdminCredentials } = require("./credentials");

describe("admin credentials", () => {
  it("accepts matching email and password from env", () => {
    process.env.ADMIN_EMAIL = "admin@spdi.local";
    process.env.ADMIN_PASSWORD = "admin123";
    assert.equal(isAdminCredentials("admin@spdi.local", "admin123"), true);
  });

  it("rejects wrong email or password", () => {
    process.env.ADMIN_EMAIL = "admin@spdi.local";
    process.env.ADMIN_PASSWORD = "admin123";
    assert.equal(isAdminCredentials("other@spdi.local", "admin123"), false);
    assert.equal(isAdminCredentials("admin@spdi.local", "wrong"), false);
  });

  it("rejects when env is missing", () => {
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
    assert.equal(isAdminCredentials("admin@spdi.local", "admin123"), false);
  });
});
