import { redirect } from "next/navigation";
import type { Admin } from "./repository";
import { currentAdmin } from "./session";

export const LOGIN_PAGE = "/admin/login";

/**
 * The signed-in admin, or a redirect to the sign-in page. Every dashboard page
 * calls this itself: a layout's check alone is not enough, because layouts are
 * not re-run on every client-side navigation.
 */
export async function requireAdmin(): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect(LOGIN_PAGE);
  return admin;
}
