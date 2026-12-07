"use client";

import { useActionState } from "react";
import { signIn } from "@/app/admin/actions";
import { BottomGradient, Label, LabelInputContainer } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { fill } from "@/lib/i18n";
import { INITIAL_SIGN_IN_STATE, type SignInState } from "@/lib/newsroom/form-state";
import type { NewsroomStrings } from "@/lib/newsroom/strings";

const UNAVAILABLE = "Sign-in is unavailable right now (the database could not be reached). Try again in a moment.";

function errorMessage(state: SignInState, strings: NewsroomStrings): string | null {
  switch (state.error) {
    case "tooManyAttempts":
      return fill(strings.tooManyAttempts, { minutes: state.minutes ?? 15 });
    case "wrongCredentials":
      return strings.wrongCredentials;
    case "notConfigured":
      return strings.notConfigured;
    case "unavailable":
      return UNAVAILABLE;
    default:
      return null;
  }
}

/** Admin sign-in built from Aceternity's Signup Form pieces (glow inputs, gradient-edged button). */
export function LoginForm({ strings }: { strings: NewsroomStrings }) {
  const [state, formAction, pending] = useActionState(signIn, INITIAL_SIGN_IN_STATE);
  const message = errorMessage(state, strings);

  return (
    <form action={formAction} className="mt-8 space-y-5" aria-describedby={message ? "login-error" : undefined}>
      <LabelInputContainer>
        <Label htmlFor="email">{strings.email}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="hello@app.com"
          required
          aria-invalid={state.error === "wrongCredentials" || undefined}
        />
      </LabelInputContainer>
      <LabelInputContainer>
        <Label htmlFor="password">{strings.password}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          required
          aria-invalid={state.error === "wrongCredentials" || undefined}
        />
      </LabelInputContainer>

      <p id="login-error" role="alert" className="min-h-5 text-sm font-medium text-red-400">
        {message}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="group/btn relative block h-11 w-full rounded-md bg-gradient-to-b from-blue-500 to-blue-600 font-semibold text-white shadow-[0_8px_24px_-8px_rgba(59,130,246,0.7),inset_0_1px_0_rgba(255,255,255,0.25)] transition hover:from-blue-400 hover:to-blue-600 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? strings.signingIn : strings.signIn}
        <BottomGradient />
      </button>
    </form>
  );
}
