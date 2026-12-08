import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminBrand } from "@/components/admin/brand";
import { LoginForm } from "@/components/admin/login-form";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { adminConfigured, currentAdmin } from "@/lib/admin/session";
import { getNewsroomStrings } from "@/lib/newsroom/strings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

async function signedIn(): Promise<boolean> {
  try {
    return (await currentAdmin()) !== null;
  } catch (error: unknown) {
    // The form still renders and reports the problem when someone tries to sign in.
    console.error("[admin] could not check the session", error);
    return false;
  }
}

export default async function LoginPage() {
  const configured = adminConfigured();
  if (configured && (await signedIn())) redirect("/admin");
  const strings = getNewsroomStrings("en");

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Brand panel: Aceternity Background Beams behind the logo. */}
      <div className="relative hidden overflow-hidden bg-[linear-gradient(160deg,#0b0d17_0%,#11131f_55%,#0a0a0f_100%)] lg:flex lg:items-center lg:justify-center">
        <BackgroundBeams />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(99,102,241,0.12),transparent_60%)]" />
        <div className="relative z-10 flex flex-col items-center gap-5 px-10 text-center">
          <AdminBrand size="lg" />
          <p className="max-w-sm text-base text-neutral-400">News from the land of five rivers. Newsroom admin.</p>
        </div>
      </div>

      <main className="flex items-center justify-center bg-[#1a1a1a] px-6 py-16">
        <div className="w-full max-w-sm">
          <AdminBrand className="mb-10 flex justify-center lg:hidden" />
          <h1 className="text-center text-2xl font-bold tracking-tight text-white">{strings.signInTitle}</h1>
          <p className="mt-2 text-center text-sm text-neutral-400">{strings.signInNote}</p>

          {configured ? (
            <LoginForm strings={strings} />
          ) : (
            <p className="mt-8 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">{strings.notConfigured}</p>
          )}

          <p className="mt-10 text-center text-xs text-neutral-500">
            © Taran Updates ·{" "}
            <Link href="/" className="hover:text-neutral-300">
              Back to the site
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
