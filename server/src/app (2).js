import crypto from "node:crypto";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { openDb } from "./db.js";

export const ICONS = ["grid", "chart", "chat", "code", "folder"];
export const RESULTS = ["Winner", "Finalist", "Top 10", "Participant"];
export const STATUSES = ["Stable", "Public beta", "In progress", "Archived"];

/* ---------- validation ---------- */
const text = (max, min = 0) => z.string().trim().min(min).max(max);
const optional = (max) => text(max).default("");
// Only http(s) links are accepted, so a "javascript:" link can never be stored.
const link = z.string().trim().max(300).default("").refine((v) => {
  if (v === "") return true;
  try { return ["http:", "https:"].includes(new URL(v).protocol); } catch { return false; }
}, { message: "Must be a full link starting with http:// or https://" });

const ProjectInput = z.object({
  name: text(60, 2),
  description: text(160, 2),
  problem: optional(300),
  solution: optional(300),
  why: optional(300),
  language: optional(30),
  license: optional(30),
  version: optional(20),
  status: z.enum(STATUSES).default("In progress"),
  icon: z.enum(ICONS).default("folder"),
  stars: z.coerce.number().int().min(0).max(1_000_000).default(0),
  repoUrl: link,
  liveUrl: link,
  storyUrl: link,
}).strict();

// Image: a full http(s) link, or a path inside your site's public folder such as /hackathons/trophy.jpg
const image = z.string().trim().max(300).default("").refine((v) => {
  if (v === "") return true;
  if (/^\/(?!\/)[^\s]*$/.test(v)) return true;
  try { return ["http:", "https:"].includes(new URL(v).protocol); } catch { return false; }
}, { message: "Use a full https:// link, or a path like /hackathons/photo.jpg" });

const HackathonInput = z.object({
  year: z.coerce.number().int().min(1990).max(2100),
  name: text(80, 2),
  result: z.enum(RESULTS).default("Participant"),
  projectName: optional(80),
  overview: optional(500),
  track: optional(80),
  team: optional(160),
  link,
  imageUrl: image,
}).strict();

const SettingsInput = z.object({
  members: z.coerce.number().int().min(1).max(99),
  email: z.string().trim().max(120).default("").refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { message: "Enter a valid email address, or leave it empty." }),
}).strict();

const RatingInput = z.object({ value: z.number().int().min(1).max(5) }).strict();
const CommentInput = z.object({
  name: z.string().trim().max(40).default(""),
  text: text(600, 1),
  projectId: z.string().regex(/^[a-z0-9-]{1,80}$/).nullable().optional(),
}).strict();

function friendly(issue) {
  if (issue.code === "too_small") return issue.minimum <= 1 ? "This is required." : `Too short (min ${issue.minimum}).`;
  if (issue.code === "too_big") return `Too long (max ${issue.maximum}).`;
  if (issue.code === "invalid_value") return "Pick one of the listed options.";
  if (issue.code === "invalid_type") return "This is required.";
  return issue.message;
}

class HttpError extends Error {
  constructor(status, message, fields) { super(message); this.status = status; this.fields = fields; }
}

function parse(schema, body) {
  const r = schema.safeParse(body ?? {});
  if (r.success) return r.data;
  const fields = {};
  for (const i of r.error.issues) fields[i.path.join(".") || "_"] ??= friendly(i);
  const first = Object.entries(fields)[0];
  throw new HttpError(400, first ? (first[0] === "_" ? first[1] : `${first[0]}: ${first[1]}`) : "Invalid request.", fields);
}

/* ---------- helpers ---------- */
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();
const now = () => new Date().toISOString();
const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "project";
const round1 = (n) => (n == null ? null : Math.round(n * 10) / 10);

export function createApp({ db: dbArg, adminToken, corsOrigin = "", trustProxy = 0, rateLimits = true } = {}) {
  if (!adminToken || adminToken.length < 16) throw new Error("ADMIN_TOKEN must be at least 16 characters.");
  const db = dbArg ?? openDb(":memory:");
  const adminHash = sha(adminToken);
  const app = express();

  if (trustProxy) app.set("trust proxy", trustProxy);
  app.use(helmet());
  const origins = corsOrigin.split(",").map((s) => s.trim()).filter(Boolean);
  if (origins.length) app.use(cors({ origin: origins, allowedHeaders: ["Content-Type", "Authorization", "X-Visitor-Id"], maxAge: 600 }));
  app.use(express.json({ limit: "20kb" }));

  const limiter = (windowMs, limit, extra = {}) =>
    rateLimits ? rateLimit({ windowMs, limit, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many requests. Please slow down and try again shortly." }, ...extra })
      : (_req, _res, next) => next();
  app.use("/api", limiter(15 * 60_000, 600));
  const publicWrites = limiter(10 * 60_000, 40);
  const adminFails = limiter(15 * 60_000, 30, { skipSuccessfulRequests: true });

  const visitor = (req) => {
    const v = req.get("x-visitor-id") || "";
    return /^[A-Za-z0-9-]{16,64}$/.test(v) ? v : null;
  };
  const needVisitor = (req) => visitor(req) ?? (() => { throw new HttpError(400, "Missing visitor id."); })();

  const requireAdmin = [adminFails, (req, _res, next) => {
    const m = /^Bearer (.+)$/.exec(req.get("authorization") || "");
    if (!m || !crypto.timingSafeEqual(sha(m[1]), adminHash)) throw new HttpError(401, "Team password is incorrect.");
    next();
  }];

  /* ---------- queries ---------- */
  const projectRow = (r) => ({
    id: r.id, name: r.name, icon: r.icon, description: r.description,
    problem: r.problem, solution: r.solution, why: r.why,
    language: r.language, license: r.license, version: r.version,
    status: r.status, stars: r.stars,
    repoUrl: r.repo_url, liveUrl: r.live_url, storyUrl: r.story_url,
    rating: { avg: round1(r.rating_avg), count: r.rating_count ?? 0, mine: r.mine ?? 0 },
  });
  const LIST_SQL = `
    SELECT p.*, COALESCE(r.cnt,0) AS rating_count, r.avg AS rating_avg, m.value AS mine
    FROM projects p
    LEFT JOIN (SELECT project_id, COUNT(*) cnt, AVG(value) avg FROM ratings GROUP BY project_id) r ON r.project_id = p.id
    LEFT JOIN ratings m ON m.project_id = p.id AND m.visitor_id = @visitor`;
  const getProject = (id, v) => {
    const r = db.prepare(`${LIST_SQL} WHERE p.id = @id`).get({ id, visitor: v ?? "" });
    return r ? projectRow(r) : null;
  };
  const getRating = (id, v) => getProject(id, v).rating;
  const commentRow = (r) => ({
    id: r.id, name: r.name, text: r.text, projectId: r.project_id,
    createdAt: r.created_at, helpful: r.helpful, liked: !!r.liked,
  });
  const COMMENT_SQL = `
    SELECT c.*, (SELECT COUNT(*) FROM comment_likes l WHERE l.comment_id = c.id) AS helpful,
           EXISTS(SELECT 1 FROM comment_likes l WHERE l.comment_id = c.id AND l.visitor_id = @visitor) AS liked
    FROM comments c`;

  const projectId = (req) => {
    if (!/^[a-z0-9-]{1,80}$/.test(req.params.id)) throw new HttpError(404, "Project not found.");
    return req.params.id;
  };
  const commentId = (req) => {
    const n = Number(req.params.id);
    if (!Number.isInteger(n) || n < 1) throw new HttpError(404, "Comment not found.");
    return n;
  };

  /* ---------- public routes ---------- */
  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  app.get("/api/projects", (req, res) => {
    const rows = db.prepare(`${LIST_SQL} ORDER BY p.position, p.created_at, p.id`).all({ visitor: visitor(req) ?? "" });
    res.json(rows.map(projectRow));
  });

  app.get("/api/comments", (req, res) => {
    const rows = db.prepare(`${COMMENT_SQL} ORDER BY c.created_at DESC, c.id DESC LIMIT 200`).all({ visitor: visitor(req) ?? "" });
    res.json(rows.map(commentRow));
  });

  app.put("/api/projects/:id/rating", publicWrites, (req, res) => {
    const id = projectId(req), v = needVisitor(req);
    const { value } = parse(RatingInput, req.body);
    if (!getProject(id)) throw new HttpError(404, "Project not found.");
    db.prepare(`INSERT INTO ratings (project_id, visitor_id, value, created_at) VALUES (?,?,?,?)
                ON CONFLICT(project_id, visitor_id) DO UPDATE SET value = excluded.value`).run(id, v, value, now());
    res.json({ rating: getRating(id, v) });
  });

  app.delete("/api/projects/:id/rating", publicWrites, (req, res) => {
    const id = projectId(req), v = needVisitor(req);
    if (!getProject(id)) throw new HttpError(404, "Project not found.");
    db.prepare("DELETE FROM ratings WHERE project_id = ? AND visitor_id = ?").run(id, v);
    res.json({ rating: getRating(id, v) });
  });

  app.post("/api/comments", publicWrites, (req, res) => {
    const input = parse(CommentInput, req.body);
    const pid = input.projectId ?? null;
    if (pid && !getProject(pid)) throw new HttpError(400, "That project does not exist.");
    const name = input.name.replace(/[\u0000-\u001f\u007f]/g, "").trim() || "Anonymous";
    const info = db.prepare("INSERT INTO comments (project_id, name, text, created_at) VALUES (?,?,?,?)").run(pid, name, input.text, now());
    const row = db.prepare(`${COMMENT_SQL} WHERE c.id = @id`).get({ id: info.lastInsertRowid, visitor: visitor(req) ?? "" });
    res.status(201).json(commentRow(row));
  });

  app.post("/api/comments/:id/helpful", publicWrites, (req, res) => {
    const id = commentId(req), v = needVisitor(req);
    if (!db.prepare("SELECT 1 FROM comments WHERE id = ?").get(id)) throw new HttpError(404, "Comment not found.");
    const del = db.prepare("DELETE FROM comment_likes WHERE comment_id = ? AND visitor_id = ?").run(id, v);
    if (!del.changes) db.prepare("INSERT INTO comment_likes (comment_id, visitor_id) VALUES (?,?)").run(id, v);
    const helpful = db.prepare("SELECT COUNT(*) n FROM comment_likes WHERE comment_id = ?").get(id).n;
    res.json({ helpful, liked: !del.changes });
  });

  /* ---------- team-only routes ---------- */
  app.post("/api/admin/login", requireAdmin, (_req, res) => res.json({ ok: true }));

  app.post("/api/projects", requireAdmin, (req, res) => {
    const d = parse(ProjectInput, req.body);
    const base = slugify(d.name);
    let id = base, n = 2;
    while (db.prepare("SELECT 1 FROM projects WHERE id = ?").get(id)) id = `${base}-${n++}`;
    const t = now();
    db.prepare(`INSERT INTO projects (id,name,description,problem,solution,why,language,license,version,status,icon,stars,repo_url,live_url,story_url,position,created_at,updated_at)
                VALUES (@id,@name,@description,@problem,@solution,@why,@language,@license,@version,@status,@icon,@stars,@repoUrl,@liveUrl,@storyUrl,
                        (SELECT COALESCE(MAX(position),0)+1 FROM projects),@t,@t)`).run({ ...d, id, t });
    res.status(201).json(getProject(id));
  });

  app.put("/api/projects/:id", requireAdmin, (req, res) => {
    const id = projectId(req);
    const d = parse(ProjectInput, req.body);
    const info = db.prepare(`UPDATE projects SET name=@name, description=@description, problem=@problem, solution=@solution, why=@why,
        language=@language, license=@license, version=@version, status=@status, icon=@icon, stars=@stars,
        repo_url=@repoUrl, live_url=@liveUrl, story_url=@storyUrl, updated_at=@t WHERE id=@id`).run({ ...d, id, t: now() });
    if (!info.changes) throw new HttpError(404, "Project not found.");
    res.json(getProject(id));
  });

  app.delete("/api/projects/:id", requireAdmin, (req, res) => {
    const info = db.prepare("DELETE FROM projects WHERE id = ?").run(projectId(req));
    if (!info.changes) throw new HttpError(404, "Project not found.");
    res.status(204).end();
  });

  app.delete("/api/comments/:id", requireAdmin, (req, res) => {
    const info = db.prepare("DELETE FROM comments WHERE id = ?").run(commentId(req));
    if (!info.changes) throw new HttpError(404, "Comment not found.");
    res.status(204).end();
  });

  /* ---------- hackathons ---------- */
  const hackRow = (r) => ({
    id: r.id, year: r.year, name: r.name, result: r.result, projectName: r.project_name,
    overview: r.overview, track: r.track, team: r.team, link: r.link, imageUrl: r.image_url,
  });
  const getHack = (id) => { const r = db.prepare("SELECT * FROM hackathons WHERE id = ?").get(id); return r ? hackRow(r) : null; };
  const hackId = (req) => {
    if (!/^[a-z0-9-]{1,80}$/.test(req.params.id)) throw new HttpError(404, "Hackathon not found.");
    return req.params.id;
  };

  app.get("/api/hackathons", (_req, res) => {
    res.json(db.prepare("SELECT * FROM hackathons ORDER BY year DESC, created_at ASC, id").all().map(hackRow));
  });

  app.post("/api/hackathons", requireAdmin, (req, res) => {
    const d = parse(HackathonInput, req.body);
    const base = slugify(`${d.name}-${d.year}`);
    let id = base, n = 2;
    while (db.prepare("SELECT 1 FROM hackathons WHERE id = ?").get(id)) id = `${base}-${n++}`;
    const t = now();
    db.prepare(`INSERT INTO hackathons (id,year,name,result,project_name,overview,track,team,link,image_url,created_at,updated_at)
                VALUES (@id,@year,@name,@result,@projectName,@overview,@track,@team,@link,@imageUrl,@t,@t)`).run({ ...d, id, t });
    res.status(201).json(getHack(id));
  });

  app.put("/api/hackathons/:id", requireAdmin, (req, res) => {
    const id = hackId(req);
    const d = parse(HackathonInput, req.body);
    const info = db.prepare(`UPDATE hackathons SET year=@year, name=@name, result=@result, project_name=@projectName, overview=@overview,
        track=@track, team=@team, link=@link, image_url=@imageUrl, updated_at=@t WHERE id=@id`).run({ ...d, id, t: now() });
    if (!info.changes) throw new HttpError(404, "Hackathon not found.");
    res.json(getHack(id));
  });

  app.delete("/api/hackathons/:id", requireAdmin, (req, res) => {
    const info = db.prepare("DELETE FROM hackathons WHERE id = ?").run(hackId(req));
    if (!info.changes) throw new HttpError(404, "Hackathon not found.");
    res.status(204).end();
  });

  /* ---------- site details + live numbers (Contact page) ---------- */
  const readSettings = () => {
    const m = Object.fromEntries(db.prepare("SELECT key, value FROM settings").all().map((r) => [r.key, r.value]));
    return { members: Number.isInteger(Number(m.members)) && Number(m.members) > 0 ? Number(m.members) : 4, email: m.email ?? "" };
  };
  const readStats = () => ({
    projects: db.prepare("SELECT COUNT(*) n FROM projects").get().n,
    hackathons: db.prepare("SELECT COUNT(*) n FROM hackathons").get().n,
    awards: db.prepare("SELECT COUNT(*) n FROM hackathons WHERE result = 'Winner'").get().n,
    ...readSettings(),
  });

  app.get("/api/stats", (_req, res) => res.json(readStats()));

  app.put("/api/settings", requireAdmin, (req, res) => {
    const d = parse(SettingsInput, req.body);
    const up = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
    db.transaction(() => { up.run("members", String(d.members)); up.run("email", d.email); })();
    res.json(readStats());
  });

  /* ---------- errors ---------- */
  app.use("/api", (_req, _res, next) => next(new HttpError(404, "Not found.")));
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, fields: err.fields });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "That request is too large." });
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON." });
    console.error("Unexpected error:", err.message);
    res.status(500).json({ error: "Something went wrong on our side. Please try again." });
  });

  return app;
}
