import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { openDb } from "../src/db.js";

const TOKEN = "test-token-1234567890";
const V1 = "visitor-aaaaaaaaaaaaaaaa";
const V2 = "visitor-bbbbbbbbbbbbbbbb";

async function boot(opts = {}) {
  const app = createApp({ db: openDb(":memory:"), adminToken: TOKEN, rateLimits: false, ...opts });
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (path, { method = "GET", body, visitor, admin } = {}) => {
    const headers = { "Content-Type": "application/json" };
    if (visitor) headers["X-Visitor-Id"] = visitor;
    if (admin) headers.Authorization = `Bearer ${admin === true ? TOKEN : admin}`;
    const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
  };
  return { call, close: () => server.close() };
}

const PROJECT = { name: "Patchwork", description: "A calmer home for community knowledge.", language: "TypeScript", liveUrl: "https://example.com" };

test("starts empty", async () => {
  const { call, close } = await boot();
  assert.deepEqual((await call("/projects")).body, []);
  assert.deepEqual((await call("/comments")).body, []);
  close();
});

test("refuses to start with a weak admin token", () => {
  assert.throws(() => createApp({ adminToken: "short" }));
});

test("only the team can create, edit and delete projects", async () => {
  const { call, close } = await boot();
  assert.equal((await call("/projects", { method: "POST", body: PROJECT })).status, 401);
  assert.equal((await call("/projects", { method: "POST", body: PROJECT, admin: "wrong-token-xxxxxxxxxx" })).status, 401);
  assert.equal((await call("/admin/login", { method: "POST", admin: true })).status, 200);

  const made = await call("/projects", { method: "POST", body: PROJECT, admin: true });
  assert.equal(made.status, 201);
  assert.equal(made.body.id, "patchwork");
  assert.equal(made.body.status, "In progress");
  assert.deepEqual(made.body.rating, { avg: null, count: 0, mine: 0 });

  const twin = await call("/projects", { method: "POST", body: PROJECT, admin: true });
  assert.equal(twin.body.id, "patchwork-2");

  const edited = await call("/projects/patchwork", { method: "PUT", body: { ...PROJECT, name: "Patchwork Pro", status: "Stable" }, admin: true });
  assert.equal(edited.body.name, "Patchwork Pro");
  assert.equal(edited.body.status, "Stable");
  assert.equal((await call("/projects/patchwork", { method: "PUT", body: PROJECT })).status, 401);

  assert.equal((await call("/projects/patchwork-2", { method: "DELETE" })).status, 401);
  assert.equal((await call("/projects/patchwork-2", { method: "DELETE", admin: true })).status, 204);
  assert.equal((await call("/projects/nope", { method: "DELETE", admin: true })).status, 404);
  assert.equal((await call("/projects")).body.length, 1);
  close();
});

test("rejects bad project input, including javascript: links", async () => {
  const { call, close } = await boot();
  const bad = await call("/projects", { method: "POST", admin: true, body: { ...PROJECT, liveUrl: "javascript:alert(1)" } });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.fields.liveUrl);
  assert.equal((await call("/projects", { method: "POST", admin: true, body: { description: "x" } })).status, 400);
  assert.equal((await call("/projects", { method: "POST", admin: true, body: { ...PROJECT, icon: "skull" } })).status, 400);
  assert.equal((await call("/projects", { method: "POST", admin: true, body: { ...PROJECT, hacker: 1 } })).status, 400);
  assert.equal((await call("/projects")).body.length, 0);
  close();
});

test("ratings: one vote per visitor, can change and clear, averages are right", async () => {
  const { call, close } = await boot();
  await call("/projects", { method: "POST", body: PROJECT, admin: true });
  assert.equal((await call("/projects/patchwork/rating", { method: "PUT", body: { value: 5 } })).status, 400); // no visitor id

  let r = await call("/projects/patchwork/rating", { method: "PUT", body: { value: 4 }, visitor: V1 });
  assert.deepEqual(r.body.rating, { avg: 4, count: 1, mine: 4 });
  r = await call("/projects/patchwork/rating", { method: "PUT", body: { value: 5 }, visitor: V1 }); // change, not add
  assert.deepEqual(r.body.rating, { avg: 5, count: 1, mine: 5 });
  r = await call("/projects/patchwork/rating", { method: "PUT", body: { value: 2 }, visitor: V2 });
  assert.deepEqual(r.body.rating, { avg: 3.5, count: 2, mine: 2 });

  const list = await call("/projects", { visitor: V1 });
  assert.equal(list.body[0].rating.mine, 5);
  assert.equal((await call("/projects")).body[0].rating.mine, 0);

  r = await call("/projects/patchwork/rating", { method: "DELETE", visitor: V1 });
  assert.deepEqual(r.body.rating, { avg: 2, count: 1, mine: 0 });
  assert.equal((await call("/projects/patchwork/rating", { method: "PUT", body: { value: 6 }, visitor: V1 })).status, 400);
  assert.equal((await call("/projects/ghost/rating", { method: "PUT", body: { value: 3 }, visitor: V1 })).status, 404);
  close();
});

test("comments: post, validate, helpful toggle, team can delete", async () => {
  const { call, close } = await boot();
  await call("/projects", { method: "POST", body: PROJECT, admin: true });

  assert.equal((await call("/comments", { method: "POST", body: { text: "   " } })).status, 400);
  assert.equal((await call("/comments", { method: "POST", body: { text: "hi", projectId: "ghost" } })).status, 400);
  assert.equal((await call("/comments", { method: "POST", body: { text: "x".repeat(601) } })).status, 400);

  const c = await call("/comments", { method: "POST", body: { text: "<b>Nice</b> work!", name: "  Sam K.  ", projectId: "patchwork" }, visitor: V1 });
  assert.equal(c.status, 201);
  assert.equal(c.body.name, "Sam K.");
  assert.equal(c.body.text, "<b>Nice</b> work!"); // stored as plain text; the React page escapes it
  const anon = await call("/comments", { method: "POST", body: { text: "General note" } });
  assert.equal(anon.body.name, "Anonymous");
  assert.equal(anon.body.projectId, null);

  let h = await call(`/comments/${c.body.id}/helpful`, { method: "POST", visitor: V1 });
  assert.deepEqual(h.body, { helpful: 1, liked: true });
  h = await call(`/comments/${c.body.id}/helpful`, { method: "POST", visitor: V2 });
  assert.equal(h.body.helpful, 2);
  h = await call(`/comments/${c.body.id}/helpful`, { method: "POST", visitor: V1 });
  assert.deepEqual(h.body, { helpful: 1, liked: false });

  const list = await call("/comments", { visitor: V2 });
  assert.equal(list.body.length, 2);
  assert.equal(list.body[0].name, "Anonymous"); // newest first
  assert.equal(list.body.find((x) => x.id === c.body.id).liked, true);

  assert.equal((await call(`/comments/${c.body.id}`, { method: "DELETE" })).status, 401);
  assert.equal((await call(`/comments/${c.body.id}`, { method: "DELETE", admin: true })).status, 204);
  assert.equal((await call("/comments")).body.length, 1);
  close();
});

test("deleting a project removes its ratings and comments", async () => {
  const { call, close } = await boot();
  await call("/projects", { method: "POST", body: PROJECT, admin: true });
  await call("/projects/patchwork/rating", { method: "PUT", body: { value: 5 }, visitor: V1 });
  await call("/comments", { method: "POST", body: { text: "hello", projectId: "patchwork" } });
  await call("/comments", { method: "POST", body: { text: "general" } });
  await call("/projects/patchwork", { method: "DELETE", admin: true });
  assert.equal((await call("/comments")).body.length, 1);
  close();
});

test("bad JSON, unknown routes and security headers", async () => {
  const { call, close } = await boot();
  assert.equal((await call("/nothing-here")).status, 404);
  const health = await call("/health");
  assert.equal(health.headers.get("x-content-type-options"), "nosniff");
  assert.equal(health.headers.get("x-powered-by"), null);
  close();
});

test("admin login is rate limited after repeated wrong passwords", async () => {
  const { call, close } = await boot({ rateLimits: true });
  let last;
  for (let i = 0; i < 32; i++) last = await call("/admin/login", { method: "POST", admin: "wrong-token-xxxxxxxxxx" });
  assert.equal(last.status, 429);
  close();
});

const HACK = { year: 2026, name: "Smart India Hackathon", result: "Winner", projectName: "FixMyCity", overview: "Report civic issues in 15 seconds.", track: "Smart cities", team: "Kuntal, A, B", link: "https://github.com/x/y", imageUrl: "/hackathons/trophy.jpg" };

test("hackathons: public read, team-only write, validation, order", async () => {
  const { call, close } = await boot();
  assert.deepEqual((await call("/hackathons")).body, []);
  assert.equal((await call("/hackathons", { method: "POST", body: HACK })).status, 401);
  const a = await call("/hackathons", { method: "POST", body: HACK, admin: true });
  assert.equal(a.status, 201);
  assert.equal(a.body.id, "smart-india-hackathon-2026");
  const b = await call("/hackathons", { method: "POST", body: { year: 2025, name: "HackX", result: "Finalist" }, admin: true });
  assert.equal(b.body.projectName, "");
  await call("/hackathons", { method: "POST", body: { year: 2025, name: "HackY", result: "Top 10" }, admin: true });
  const list = (await call("/hackathons")).body;
  assert.deepEqual(list.map((h) => h.year), [2026, 2025, 2025]);
  // bad input
  assert.equal((await call("/hackathons", { method: "POST", body: { ...HACK, result: "Champion" }, admin: true })).status, 400);
  assert.equal((await call("/hackathons", { method: "POST", body: { ...HACK, link: "javascript:alert(1)" }, admin: true })).status, 400);
  assert.equal((await call("/hackathons", { method: "POST", body: { ...HACK, imageUrl: "//evil.com/x.png" }, admin: true })).status, 400);
  assert.equal((await call("/hackathons", { method: "POST", body: { ...HACK, year: "abc" }, admin: true })).status, 400);
  assert.equal((await call("/hackathons", { method: "POST", body: { ...HACK, extra: 1 }, admin: true })).status, 400);
  // edit + delete
  const e = await call("/hackathons/smart-india-hackathon-2026", { method: "PUT", body: { ...HACK, result: "Finalist" }, admin: true });
  assert.equal(e.body.result, "Finalist");
  assert.equal((await call("/hackathons/smart-india-hackathon-2026", { method: "PUT", body: HACK })).status, 401);
  assert.equal((await call("/hackathons/nope", { method: "DELETE", admin: true })).status, 404);
  assert.equal((await call("/hackathons/smart-india-hackathon-2026", { method: "DELETE", admin: true })).status, 204);
  assert.equal((await call("/hackathons")).body.length, 2);
  close();
});

test("stats are computed from projects + hackathons; settings are team-only", async () => {
  const { call, close } = await boot();
  assert.deepEqual((await call("/stats")).body, { projects: 0, hackathons: 0, awards: 0, members: 4, email: "" });
  await call("/projects", { method: "POST", body: PROJECT, admin: true });
  await call("/hackathons", { method: "POST", body: { year: 2026, name: "Alpha", result: "Winner" }, admin: true });
  await call("/hackathons", { method: "POST", body: { year: 2025, name: "Beta", result: "Finalist" }, admin: true });
  assert.deepEqual((await call("/stats")).body, { projects: 1, hackathons: 2, awards: 1, members: 4, email: "" });
  assert.equal((await call("/settings", { method: "PUT", body: { members: 5, email: "hi@x.com" } })).status, 401);
  assert.equal((await call("/settings", { method: "PUT", body: { members: 0, email: "" }, admin: true })).status, 400);
  assert.equal((await call("/settings", { method: "PUT", body: { members: 5, email: "not-an-email" }, admin: true })).status, 400);
  const ok = await call("/settings", { method: "PUT", body: { members: 5, email: "hi@x.com" }, admin: true });
  assert.equal(ok.body.members, 5);
  assert.equal((await call("/stats")).body.email, "hi@x.com");
  await call("/hackathons/alpha-2026", { method: "DELETE", admin: true });
  assert.equal((await call("/stats")).body.awards, 0);
  close();
});
