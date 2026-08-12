const { describe, it, before } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const cookieParser = require("cookie-parser");
const request = require("supertest");

const authRouter = require("./auth");
const requireAdmin = require("../middleware/requireAdmin");

describe("auth API", () => {
  let app;

  before(() => {
    process.env.ADMIN_EMAIL = "admin@spdi.local";
    process.env.ADMIN_PASSWORD = "admin123";
    process.env.JWT_SECRET = "test-jwt-secret";

    app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/auth", authRouter);
    app.get("/api/eventos", requireAdmin, (_req, res) => {
      res.json([]);
    });
  });

  it("rejects wrong credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@spdi.local", password: "wrong" });
    assert.equal(res.status, 401);
    assert.equal(res.body.erro, "Credenciais inválidas.");
  });

  it("logs in with admin credentials and reports admin on /me", async () => {
    const agent = request.agent(app);
    const login = await agent.post("/api/auth/login").send({
      email: "admin@spdi.local",
      password: "admin123",
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.role, "admin");

    const me = await agent.get("/api/auth/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.role, "admin");
  });

  it("returns guest on /me without cookie", async () => {
    const res = await request(app).get("/api/auth/me");
    assert.equal(res.status, 200);
    assert.equal(res.body.role, "guest");
  });

  it("blocks admin API without cookie", async () => {
    const res = await request(app).get("/api/eventos");
    assert.equal(res.status, 401);
    assert.equal(res.body.erro, "Não autorizado.");
  });

  it("allows admin API with cookie after login", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({
      email: "admin@spdi.local",
      password: "admin123",
    });
    const res = await agent.get("/api/eventos");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
  });

  it("logout returns to guest", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({
      email: "admin@spdi.local",
      password: "admin123",
    });
    const logout = await agent.post("/api/auth/logout");
    assert.equal(logout.status, 200);
    const me = await agent.get("/api/auth/me");
    assert.equal(me.body.role, "guest");
  });
});
