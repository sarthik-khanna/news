"use client";

import { useActionState } from "react";
import { LockKeyhole } from "lucide-react";
import { signIn } from "@/app/[lang]/newsroom/actions";
import { fill, type Locale } from "@/lib/i18n";
import { INITIAL_SIGN_IN_STATE } from "@/lib/newsroom/form-state";
import type { NewsroomStrings } from "@/lib/newsroom/strings";

export function SignInForm({ uiLang, strings }: { uiLang: Locale; strings: NewsroomStrings }) {
  const [state, formAction, pending] = useActionState(signIn, INITIAL_SIGN_IN_STATE);
  const message =
    state.error === "tooManyAttempts"
      ? fill(strings.tooManyAttempts, { minutes: state.minutes ?? 15 })
      : state.error === "wrongPassword"
        ? strings.wrongPassword
        : state.error === "notConfigured"
          ? strings.notConfigured
          : null;

  return (
    <form action={formAction} className="max-w-md border-t-4 border-ink bg-white p-6 sm:p-8">
      <input type="hidden" name="ui" value={uiLang} />
      <h2 className="headline-tight flex items-center gap-2.5 text-2xl">
        <LockKeyhole className="h-5 w-5 text-crimson" aria-hidden />
        {strings.signInTitle}
      </h2>
      <p className="mt-2 text-slate">{strings.signInNote}</p>
      <label htmlFor="password" className="headline mt-6 block text-lg">
        {strings.password}
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        aria-invalid={state.error ? true : undefined}
        aria-describedby={message ? "password-error" : undefined}
        className="mt-2 w-full border-2 border-rule bg-white px-3.5 py-2.5 text-ink focus:border-ink focus:outline-none"
      />
      <p id="password-error" role="alert" className="mt-2 min-h-5 text-sm font-semibold text-crimson">
        {message}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="mt-4 bg-ink px-6 py-2.5 font-semibold text-white transition-colors hover:bg-crimson disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? strings.signingIn : strings.signIn}
      </button>
    </form>
  );
}
