"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { saveStoryMeta } from "@/app/admin/actions";
import { Input, Textarea } from "@/components/ui/input";
import { BottomGradient, Label } from "@/components/ui/label";
import { LANGUAGE_NAMES, type Locale } from "@/lib/i18n";
import { INITIAL_META_STATE } from "@/lib/newsroom/form-state";
import { META_LIMITS, metaField, type MetaField, type MetaOverride } from "@/lib/newsroom/meta";
import type { NewsroomStrings } from "@/lib/newsroom/strings";
import { cn } from "@/lib/utils";

/** One edition of the story as the edit page shows it. */
export interface MetaEdition {
  lang: Locale;
  /** The edition's page, site-relative. */
  path: string;
  /** What the edition uses when the admin writes nothing (the translated headline and summary). */
  automatic: { title: string; description: string };
  /** What the admin wrote before, if anything. */
  custom: MetaOverride | null;
}

interface MetaFormProps {
  id: string;
  editions: MetaEdition[];
  strings: NewsroomStrings;
}

/** Custom search and share text for each edition of one story. */
export function MetaForm({ id, editions, strings }: MetaFormProps) {
  const [state, formAction, pending] = useActionState(saveStoryMeta, INITIAL_META_STATE);
  const invalid: Partial<Record<MetaField, true>> = state.status === "error" ? state.fields : {};

  const submit = (event: FormEvent<HTMLFormElement>) => {
    // Submitting by hand keeps what was typed if the server sends the form back.
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="space-y-5">
      <input type="hidden" name="id" value={id} />
      <div aria-live="polite" role="status">
        {state.status === "success" ? (
          <p className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-100">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden />
            {strings.metaSaved}
          </p>
        ) : null}
        {state.status === "error" ? (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-200">
            {state.message === "invalid" ? strings.metaTooLong : strings.errors[state.message]}
          </p>
        ) : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {editions.map((edition) => (
          <EditionFields key={edition.lang} edition={edition} invalid={invalid} strings={strings} />
        ))}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="group/btn relative block h-11 w-full rounded-md bg-gradient-to-br from-zinc-900 to-zinc-900 font-semibold text-white shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] transition hover:from-zinc-800 disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:px-10"
      >
        {pending ? strings.metaSaving : strings.metaSave}
        <BottomGradient />
      </button>
    </form>
  );
}

interface EditionFieldsProps {
  edition: MetaEdition;
  invalid: Partial<Record<MetaField, true>>;
  strings: NewsroomStrings;
}

function EditionFields({ edition, invalid, strings }: EditionFieldsProps) {
  const { lang, automatic, custom, path } = edition;
  const titleName = metaField("title", lang);
  const descriptionName = metaField("description", lang);
  const [title, setTitle] = useState(custom?.title ?? "");
  const [description, setDescription] = useState(custom?.description ?? "");
  const isCustom = Boolean(title.trim() || description.trim());

  return (
    <fieldset lang={lang} className="space-y-3 rounded-lg border border-white/10 bg-neutral-950/70 p-4">
      <legend className="sr-only">{LANGUAGE_NAMES[lang].english}</legend>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-neutral-200">{LANGUAGE_NAMES[lang].native}</span>
        {isCustom ? <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300">{strings.metaCustom}</span> : null}
      </div>
      <Link href={path} target="_blank" dir="ltr" className="block truncate text-xs text-emerald-300 hover:underline">
        {decodeURI(path)}
      </Link>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor={titleName}>{strings.metaTitleLabel}</Label>
          <span className={cn("text-xs tabular-nums", title.length > META_LIMITS.title ? "text-red-400" : "text-neutral-500")}>
            {title.length}/{META_LIMITS.title}
          </span>
        </div>
        <Input
          id={titleName}
          name={titleName}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={automatic.title}
          maxLength={META_LIMITS.title}
          aria-invalid={invalid[titleName]}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor={descriptionName}>{strings.metaDescriptionLabel}</Label>
          <span className={cn("text-xs tabular-nums", description.length > META_LIMITS.description ? "text-red-400" : "text-neutral-500")}>
            {description.length}/{META_LIMITS.description}
          </span>
        </div>
        <Textarea
          id={descriptionName}
          name={descriptionName}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={automatic.description}
          maxLength={META_LIMITS.description}
          aria-invalid={invalid[descriptionName]}
        />
      </div>
    </fieldset>
  );
}
