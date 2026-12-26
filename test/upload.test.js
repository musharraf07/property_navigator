import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import https from "node:https";
import { Writable, Readable } from "node:stream";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import User from "../api/models/user.model.js";
import upload from "../api/routes/upload.route.js";

test("authenticated image uploads and validation without external storage", async (t) => {
  const app = express();
  app.set("env", "test");
  app.use(cookieParser());
  app.use("/api/upload", upload);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");

  // Isolated test process. Do not load .env or contact Cloudinary.
  process.env.JWT_SECRET = randomUUID();
  process.env.CLOUDINARY_CLOUD_NAME = "localtest";
  process.env.CLOUDINARY_API_KEY = "123";
  process.env.CLOUDINARY_API_SECRET = randomUUID();
  const id = "0123456789abcdef01234567";
  const sid = randomUUID();
  const token = jwt.sign({ id }, process.env.JWT_SECRET, { jwtid: sid, expiresIn: 60 });
  t.mock.method(User, "findOne", filter => ({
    select: async () => filter._id === id && filter.sessionIds === sid ? { id } : null,
  }));
  const url = "https://example.invalid/image.png";
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
  let payload;
  let path;
  let status = 200;
  t.mock.method(https, "request", (options, respond) => {
    path = options.path;
    const chunks = [];
    const request = new Writable({
      write(chunk, encoding, done) {
        chunks.push(chunk);
        done();
      },
      final(done) {
        payload = Buffer.concat(chunks);
        const data = status === 200 ? { secure_url: url } : { error: { message: "private provider details" } };
        const response = Readable.from([Buffer.from(JSON.stringify(data))]);
        response.statusCode = status;
        respond(response);
        done();
      },
    });
    request.setTimeout = () => {};
    return request;
  });

  function send(bytes, type = "image/png", signedIn = true) {
    const body = new FormData();
    body.append("image", new Blob([bytes], { type }), "upload.png");
    const headers = { "X-Requested-With": "PropertyNavigator" };
    if (signedIn) headers.cookie = "access_token=" + token;
    return fetch("http://127.0.0.1:" + server.address().port + "/api/upload", {
      method: "POST", headers, body,
    });
  }

  assert.equal((await send(png, "image/png", false)).status, 401);
  assert.equal((await send(png, "image/jpeg")).status, 415);
  assert.equal((await send(Buffer.alloc(2097153))).status, 413);
  assert.equal(payload, undefined);
  const response = await send(png);
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { url });
  assert.match(path, /localtest\/image\/upload/);
  assert.ok(payload.includes(png));
  assert.ok(payload.includes('name="signature"'));
  assert.ok(!payload.includes(process.env.CLOUDINARY_API_SECRET));
  status = 401;
  const rejected = await send(png);
  assert.equal(rejected.status, 503);
  assert.doesNotMatch(await rejected.text(), /private provider details/);
});
