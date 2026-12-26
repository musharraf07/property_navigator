import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import User from "../api/models/user.model.js";
import { hashNewPassword } from "../api/utils/account.js";
import { signOut } from "../api/controllers/auth.controller.js";
import { startSession, verifyToken, requireAdmin } from "../api/utils/verifyUser.js";

process.env.JWT_SECRET = randomUUID();

test("session cookies expire, omit secrets and recheck permissions on the server", async t => {
  const id = "0123456789abcdef01234567";
  const user = { _id: id, id, password: randomUUID(), isAdmin: true };
  let token, options, sid;
  t.mock.method(User, "findOneAndUpdate", (_, update) => {
    sid = update.$push.sessionIds.$each[0];
    return { select: async () => user };
  });
  t.mock.method(User, "findOne", filter => ({
    select: async () => filter.sessionIds === sid && filter._id === id ? user : null,
  }));
  const response = {
    cookie(name, value, flags) {
      assert.equal(name, "access_token");
      token = value;
      options = flags;
    },
    json(data) { return data; },
    clearCookie() {},
  };
  const data = await startSession(response, user);
  assert.equal(data.password, undefined);
  assert.equal(data.sessionIds, undefined);
  assert.equal(options.httpOnly, true);
  assert.equal(options.sameSite, "lax");
  const claims = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal((claims.exp - claims.iat) * 1000, options.maxAge);
  assert.equal(claims.isAdmin, undefined);
  const req = { cookies: { access_token: token } };
  user.isAdmin = false;
  await verifyToken(req, response, err => assert.ifError(err));
  assert.equal(req.user.isAdmin, false);
  requireAdmin(req, response, err => assert.equal(err.statusCode, 403));
  t.mock.method(User, "updateOne", async filter => {
    assert.equal(filter.sessionIds, sid);
    sid = null;
  });
  await signOut(req, response, err => assert.ifError(err));
  await verifyToken(req, response, err => assert.equal(err.statusCode, 401));
});

test("new passwords reject short and oversized values", () => {
  assert.throws(() => hashNewPassword("short"), { statusCode: 400 });
  assert.throws(() => hashNewPassword("x".repeat(73)), { statusCode: 400 });
});
