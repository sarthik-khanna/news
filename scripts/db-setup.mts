/**
 * Prepare the Neon database: create the tables, create or update the admin
 * account, and import stories left in the old file store (data/newsroom.json).
 *
 *   pnpm db:setup
 *
 * Reads DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD from .env.local.
 * Safe to run again: tables are only created when missing, imported stories are skipped.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { hashPassword, verifyPassword } from "../lib/admin/password.ts";

const MIN_PASSWORD_LENGTH = 8;
const root = path.resolve(import.meta.dirname, "..");

/** Sections from before the four-section layout, mapped onto the new ones. */
const LEGACY_CATEGORY: Record<string, string> = {
  news: "news",
  punjab: "news",
  india: "news",
  world: "news",
  politics: "news",
  business: "news",
  sports: "sports",
  entertainment: "entertainment",
  technology: "technology",
  "digital-play": "digital-play",
};
const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const UPLOAD_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`Missing ${name}. Add it to .env.local (see .env.example) and run again.`);
    process.exit(1);
  }
  return value;
}

const sql = neon(required("DATABASE_URL"));
const email = required("ADMIN_EMAIL").toLowerCase();
const password = required("ADMIN_PASSWORD");
if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("ADMIN_EMAIL is not a valid email address.");
  process.exit(1);
}

async function createTables() {
  const schema = await readFile(path.join(root, "db", "schema.sql"), "utf8");
  const statements = schema
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
    .filter(Boolean);
  for (const statement of statements) await sql.query(statement);
  console.log(`Tables ready (${statements.length} statements).`);
}

async function upsertAdmin() {
  const [existing] = (await sql.query("SELECT id, password_hash FROM admins WHERE email = $1", [email])) as { id: number; password_hash: string }[];
  if (existing && (await verifyPassword(password, existing.password_hash))) {
    console.log("Admin account already up to date.");
    return;
  }
  const hash = await hashPassword(password);
  await sql.query(
    `INSERT INTO admins (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [email, hash],
  );
  console.log(existing ? "Admin password updated (existing sessions are signed out)." : "Admin account created.");
}

interface LegacyPost {
  id: string;
  lang: string;
  category: string;
  title: string;
  summary: string;
  body: string;
  author: string;
  image: string | null;
  publishedAt: string;
}

const LEGACY_IMPORT_STEP = "import-data-newsroom-json";

/**
 * Copy stories from the old file store into the database, once. Later runs
 * skip it, so a story deleted in the dashboard is not brought back from the file.
 */
async function importLegacyStories() {
  const dataDir = process.env.NEWSROOM_DATA_DIR ?? path.join(root, "data");
  const file = path.join(dataDir, "newsroom.json");
  if (!existsSync(file)) return;
  const done = await sql.query("SELECT 1 FROM setup_steps WHERE step = $1", [LEGACY_IMPORT_STEP]);
  if (done.length) {
    console.log(`Old stories from ${path.relative(root, file)} were imported before; skipped.`);
    return;
  }

  const { posts } = JSON.parse(await readFile(file, "utf8")) as { posts: LegacyPost[] };
  let imported = 0;
  for (const post of posts) {
    const category = LEGACY_CATEGORY[post.category];
    if (!category) {
      console.warn(`Skipped story ${post.id}: unknown section "${post.category}".`);
      continue;
    }
    const uploadName = post.image?.startsWith("/media/") ? post.image.slice("/media/".length) : null;
    if (uploadName && UPLOAD_NAME.test(uploadName)) {
      const photo = path.join(dataDir, "uploads", uploadName);
      if (existsSync(photo)) {
        const bytes = await readFile(photo);
        await sql.query("INSERT INTO media (name, mime, bytes) VALUES ($1, $2, decode($3, 'base64')) ON CONFLICT (name) DO NOTHING", [
          uploadName,
          MIME[uploadName.split(".").pop() ?? ""],
          bytes.toString("base64"),
        ]);
      }
    }
    const rows = await sql.query(
      `INSERT INTO posts (id, lang, category, title, summary, body, author, image, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING RETURNING id`,
      [post.id, post.lang, category, post.title, post.summary, post.body, post.author, post.image, post.publishedAt],
    );
    imported += rows.length;
  }
  await sql.query("INSERT INTO setup_steps (step) VALUES ($1) ON CONFLICT (step) DO NOTHING", [LEGACY_IMPORT_STEP]);
  console.log(`Imported ${imported} of ${posts.length} stories from ${path.relative(root, file)}.`);
}

try {
  await createTables();
  await upsertAdmin();
  await importLegacyStories();
  console.log("Database ready. Sign in at /admin/login.");
} catch (error: unknown) {
  console.error("Database setup failed:", error instanceof Error ? error.message : error);
  process.exit(1);
}
