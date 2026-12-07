import { db } from "@/lib/db";

export interface Admin {
  id: number;
  email: string;
  passwordHash: string;
}

interface AdminRow {
  id: number;
  email: string;
  password_hash: string;
}

const toAdmin = (row: AdminRow): Admin => ({ id: row.id, email: row.email, passwordHash: row.password_hash });

/** Emails are stored lower-case and trimmed, so sign-in is case-insensitive. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function findAdminByEmail(email: string): Promise<Admin | null> {
  const rows = (await db().query("SELECT id, email, password_hash FROM admins WHERE email = $1", [normalizeEmail(email)])) as AdminRow[];
  return rows[0] ? toAdmin(rows[0]) : null;
}

export async function findAdminById(id: number): Promise<Admin | null> {
  const rows = (await db().query("SELECT id, email, password_hash FROM admins WHERE id = $1", [id])) as AdminRow[];
  return rows[0] ? toAdmin(rows[0]) : null;
}
