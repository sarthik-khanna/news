"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, ImagePlus } from "lucide-react";
import { publishStory } from "@/app/[lang]/newsroom/actions";
import { NewsImage } from "@/components/news/client-bits";
import { CATEGORIES, fill, LANGUAGE_NAMES, LOCALES, type Category, type Locale } from "@/lib/i18n";
import { INITIAL_PUBLISH_STATE, type PublishState } from "@/lib/newsroom/form-state";
import { LIMITS, MAX_IMAGE_BYTES, type PostField } from "@/lib/newsroom/schema";
import type { NewsroomStrings } from "@/lib/newsroom/strings";
import { cn } from "@/lib/utils";

interface PublishFormProps {
  uiLang: Locale;
  strings: NewsroomStrings;
  categoryLabels: Record<Category, string>;
  siteName: string;
}

/** The publish desk: status line on top, then a fresh form after every successful publish. */
export function PublishForm(props: PublishFormProps) {
  const [state, formAction, pending] = useActionState(publishStory, INITIAL_PUBLISH_STATE);
  const { strings } = props;

  return (
    <div>
      <div aria-live="polite" role="status">
        {state.status === "success" ? (
          <div className="mb-8 flex flex-col gap-3 border-l-[6px] border-river bg-river/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2.5 font-semibold text-ink">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-river" aria-hidden />
              {fill(strings.published, { title: state.title })}
            </p>
            <Link href={state.href} className="shrink-0 bg-ink px-4 py-2 font-semibold text-white hover:bg-crimson">
              {strings.openStory}
            </Link>
          </div>
        ) : null}
        {state.status === "error" ? (
          <p className="mb-8 border-l-[6px] border-crimson bg-crimson/10 px-5 py-4 font-semibold text-crimson-deep">{strings.errors[state.message]}</p>
        ) : null}
      </div>
      <StoryForm
        key={state.version}
        {...props}
        state={state}
        pending={pending}
        onSubmit={(formData) => startTransition(() => formAction(formData))}
      />
    </div>
  );
}

interface StoryFormProps extends PublishFormProps {
  state: PublishState;
  pending: boolean;
  onSubmit: (formData: FormData) => void;
}

function isHttps(value: string): boolean {
  return /^https:\/\/\S+$/.test(value.trim());
}

function StoryForm({ uiLang, strings, categoryLabels, siteName, state, pending, onSubmit }: StoryFormProps) {
  const [lang, setLang] = useState<Locale>(uiLang);
  const [category, setCategory] = useState<Category | "">("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const fileUrlRef = useRef<string | null>(null);

  // Free the local photo preview when the form is replaced.
  useEffect(() => () => {
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
  }, []);

  const [photoTooBig, setPhotoTooBig] = useState(false);
  const serverInvalid: Partial<Record<PostField, true>> = state.status === "error" ? state.fields : {};
  const invalid: Partial<Record<PostField, true>> = photoTooBig ? { ...serverInvalid, imageFile: true } : serverInvalid;
  const previewSrc = fileUrl ?? (isHttps(photoUrl) ? photoUrl.trim() : null);

  const choosePhoto = (input: HTMLInputElement) => {
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
    const file = input.files?.[0];
    // Too-large files never reach the server: they would exceed the upload limit and lose the draft.
    const tooBig = Boolean(file && file.size > MAX_IMAGE_BYTES);
    if (tooBig) input.value = "";
    const next = file && file.size && !tooBig ? URL.createObjectURL(file) : null;
    fileUrlRef.current = next;
    setFileUrl(next);
    setPhotoTooBig(tooBig);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    // Submitting by hand keeps what the editor typed if the server sends the form back.
    event.preventDefault();
    onSubmit(new FormData(event.currentTarget));
  };

  const describe = (id: PostField, hint?: boolean) => cn(hint && `${id}-hint`, invalid[id] && `${id}-error`) || undefined;
  const inputClass = (id: PostField) =>
    cn(
      "w-full border-2 bg-white px-3.5 py-2.5 font-body text-[1.05rem] text-ink transition-colors placeholder:text-slate/70 focus:border-ink focus:outline-none",
      invalid[id] ? "border-crimson" : "border-rule",
    );

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <form onSubmit={submit} noValidate className="space-y-8 lg:col-span-7" aria-busy={pending}>
        <fieldset aria-describedby={describe("lang")}>
          <legend className="headline text-lg">{strings.storyLanguage}</legend>
          <div className="mt-3 inline-flex border-2 border-ink">
            {LOCALES.map((code) => (
              <label key={code} className="relative cursor-pointer">
                <input type="radio" name="lang" value={code} checked={lang === code} onChange={() => setLang(code)} className="peer sr-only" />
                <span
                  lang={code}
                  className="block px-5 py-2 font-semibold text-ink transition-colors peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-crimson"
                >
                  {LANGUAGE_NAMES[code].native}
                </span>
              </label>
            ))}
          </div>
          <FieldError id="lang" show={invalid.lang} strings={strings} />
        </fieldset>

        <fieldset aria-describedby={describe("category")}>
          <legend className="headline text-lg">{strings.section}</legend>
          <p className="mt-1 text-sm text-slate">{strings.chooseSection}</p>
          <div className={cn("mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4", invalid.category && "outline outline-2 outline-offset-4 outline-crimson")}>
            {CATEGORIES.map((c) => (
              <label key={c} className="relative cursor-pointer">
                <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)} className="peer sr-only" />
                <span className="flex items-center gap-2 border-2 border-rule px-3 py-2.5 font-semibold text-ink transition-colors hover:border-ink peer-checked:border-crimson peer-checked:bg-crimson peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
                  <span aria-hidden className="h-3.5 w-[3px] rounded-full bg-current opacity-70" />
                  {categoryLabels[c]}
                </span>
              </label>
            ))}
          </div>
          <FieldError id="category" show={invalid.category} strings={strings} />
        </fieldset>

        <Field id="title" label={strings.headline} count={`${title.length}/${LIMITS.title.max}`} strings={strings} invalid={invalid.title}>
          <input
            id="title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={LIMITS.title.max}
            lang={lang}
            aria-invalid={invalid.title}
            aria-describedby={describe("title")}
            className={cn(inputClass("title"), "headline text-xl")}
          />
        </Field>

        <Field id="summary" label={strings.summary} hint={strings.summaryHint} count={`${summary.length}/${LIMITS.summary.max}`} strings={strings} invalid={invalid.summary}>
          <textarea
            id="summary"
            name="summary"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            maxLength={LIMITS.summary.max}
            lang={lang}
            aria-invalid={invalid.summary}
            aria-describedby={describe("summary", true)}
            className={inputClass("summary")}
          />
        </Field>

        <Field id="body" label={strings.body} hint={strings.bodyHint} strings={strings} invalid={invalid.body}>
          <textarea
            id="body"
            name="body"
            rows={12}
            maxLength={LIMITS.body.max}
            lang={lang}
            aria-invalid={invalid.body}
            aria-describedby={describe("body", true)}
            className={cn(inputClass("body"), "leading-relaxed")}
          />
        </Field>

        <Field id="author" label={strings.author} strings={strings} invalid={invalid.author}>
          <input
            id="author"
            name="author"
            maxLength={LIMITS.author.max}
            autoComplete="name"
            aria-invalid={invalid.author}
            aria-describedby={describe("author")}
            className={cn(inputClass("author"), "sm:max-w-sm")}
          />
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="imageFile" label={strings.photo} hint={strings.photoHint} strings={strings} invalid={invalid.imageFile}>
            <label
              className={cn(
                "flex cursor-pointer items-center gap-3 border-2 border-dashed bg-white px-3.5 py-3 text-ink transition-colors focus-within:border-ink hover:border-ink",
                invalid.imageFile ? "border-crimson" : "border-rule",
              )}
            >
              <ImagePlus className="h-5 w-5 shrink-0 text-crimson" aria-hidden />
              <input
                id="imageFile"
                name="imageFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => choosePhoto(e.target)}
                aria-invalid={invalid.imageFile}
                aria-describedby={describe("imageFile", true)}
                className="w-full text-sm file:mr-3 file:border-0 file:bg-ink file:px-3 file:py-1.5 file:font-semibold file:text-white"
              />
            </label>
          </Field>
          <Field id="imageUrl" label={strings.photoUrl} hint={strings.photoUrlHint} strings={strings} invalid={invalid.imageUrl}>
            <input
              id="imageUrl"
              name="imageUrl"
              type="url"
              inputMode="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              maxLength={LIMITS.imageUrl.max}
              placeholder="https://"
              aria-invalid={invalid.imageUrl}
              aria-describedby={describe("imageUrl", true)}
              className={inputClass("imageUrl")}
            />
          </Field>
        </div>

        <div className="flex items-center gap-4 border-t-2 border-ink pt-6">
          <button
            type="submit"
            disabled={pending}
            className="bg-crimson px-7 py-3 text-lg font-semibold text-white transition-colors hover:bg-crimson-deep disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? strings.publishing : strings.publish}
          </button>
        </div>
      </form>

      <aside className="lg:col-span-5" aria-label={strings.preview}>
        <div className="lg:sticky lg:top-20">
          <p className="headline text-lg">{strings.preview}</p>
          <p className="text-sm text-slate">{strings.previewNote}</p>
          <div className="mt-4 border-t-4 border-crimson bg-white p-4 shadow-[0_1px_0_var(--color-rule)]" lang={lang}>
            <NewsImage key={previewSrc ?? "none"} src={previewSrc} alt="" source={siteName} className="aspect-[16/10] rounded-[3px]" />
            <p className="mt-3 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-crimson">
              <span aria-hidden className="h-3 w-[3px] rounded-full bg-crimson" />
              {category ? categoryLabels[category] : strings.chooseSection}
            </p>
            <p className={cn("headline mt-1 text-2xl leading-tight", !title && "text-slate/60")}>{title || strings.previewEmpty}</p>
            {summary ? <p className="mt-2 line-clamp-3 font-body leading-relaxed text-ink/75">{summary}</p> : null}
            <p className="mt-2 text-[0.8125rem] font-semibold text-ink">{siteName}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}

interface FieldProps {
  id: PostField;
  label: string;
  hint?: string;
  count?: string;
  invalid?: true;
  strings: NewsroomStrings;
  children: ReactNode;
}

function Field({ id, label, hint, count, invalid, strings, children }: FieldProps) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="headline text-lg">
          {label}
        </label>
        {count ? <span className="text-sm tabular-nums text-slate">{count}</span> : null}
      </div>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate">
          {hint}
        </p>
      ) : null}
      <FieldError id={id} show={invalid} strings={strings} />
    </div>
  );
}

function FieldError({ id, show, strings }: { id: PostField; show?: true; strings: NewsroomStrings }) {
  if (!show) return null;
  return (
    <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-crimson">
      {strings.errors[id]}
    </p>
  );
}
