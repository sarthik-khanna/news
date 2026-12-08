"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, ImagePlus } from "lucide-react";
import { publishStory, updateStory } from "@/app/admin/actions";
import { NewsImage } from "@/components/news/client-bits";
import { Input, Textarea } from "@/components/ui/input";
import { BottomGradient, Label } from "@/components/ui/label";
import { CATEGORIES, DEFAULT_LOCALE, fill, LANGUAGE_NAMES, LOCALES, type Category, type Locale } from "@/lib/i18n";
import { INITIAL_PUBLISH_STATE, type EditionMeta, type PublishState } from "@/lib/newsroom/form-state";
import { LIMITS, MAX_IMAGE_BYTES, type NewsroomPost, type PostField } from "@/lib/newsroom/schema";
import type { NewsroomStrings } from "@/lib/newsroom/strings";
import { cn } from "@/lib/utils";

interface PublishFormProps {
  strings: NewsroomStrings;
  categoryLabels: Record<Category, string>;
  siteName: string;
  /** A published story to edit. Without one the form writes a new story. */
  story?: NewsroomPost;
}

/**
 * The publish desk: status line on top, then the form. A new story gets a fresh
 * form after every publish; an edited one comes back with its saved text.
 */
export function PublishForm(props: PublishFormProps) {
  const [state, formAction, pending] = useActionState(props.story ? updateStory : publishStory, INITIAL_PUBLISH_STATE);
  const { strings, story } = props;

  return (
    <div>
      <div aria-live="polite" role="status">
        {state.status === "success" ? (
          <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2.5 font-medium text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden />
                {fill(story ? strings.saved : strings.published, { title: state.title })}
              </p>
              <Link href={state.href} className="shrink-0 rounded-md bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-neutral-200">
                {strings.openStory}
              </Link>
            </div>
            <EditionMetas metas={state.metas} strings={strings} />
            <Link href={state.metaHref} className="mt-3 inline-block text-sm font-medium text-sky-300 hover:underline">
              {strings.metaEdit}
            </Link>
          </div>
        ) : null}
        {state.status === "error" ? (
          <p className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 font-medium text-red-200">{strings.errors[state.message]}</p>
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

const pill =
  "block cursor-pointer rounded-lg border border-white/10 bg-zinc-900 px-4 py-2 text-sm font-medium text-neutral-300 transition hover:border-white/30 peer-checked:border-sky-400 peer-checked:bg-sky-500/15 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400";

function StoryForm({ strings, categoryLabels, siteName, story, state, pending, onSubmit }: StoryFormProps) {
  const [lang, setLang] = useState<Locale>(story?.lang ?? DEFAULT_LOCALE);
  const [category, setCategory] = useState<Category | "">(story?.category ?? "");
  const [title, setTitle] = useState(story?.title ?? "");
  const [summary, setSummary] = useState(story?.summary ?? "");
  const [removePhoto, setRemovePhoto] = useState(false);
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
  const currentPhoto = story?.image && !removePhoto ? story.image : null;
  const previewSrc = fileUrl ?? (isHttps(photoUrl) ? photoUrl.trim() : currentPhoto);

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
    // Submitting by hand keeps what was typed if the server sends the form back.
    event.preventDefault();
    onSubmit(new FormData(event.currentTarget));
  };

  const describe = (id: PostField, hint?: boolean) => cn(hint && `${id}-hint`, invalid[id] && `${id}-error`) || undefined;

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form onSubmit={submit} noValidate className="space-y-7 rounded-2xl border border-white/10 bg-neutral-900/60 p-5 sm:p-7 lg:col-span-7" aria-busy={pending}>
        {story ? <input type="hidden" name="id" value={story.id} /> : null}
        <fieldset aria-describedby={describe("lang", true)}>
          <legend className="text-sm font-medium text-white">{strings.language}</legend>
          <div className={cn("mt-3 grid grid-cols-3 gap-2 sm:max-w-md", invalid.lang && "rounded-lg ring-2 ring-red-500 ring-offset-4 ring-offset-neutral-900")}>
            {LOCALES.map((l) => (
              <label key={l} className="relative">
                <input type="radio" name="lang" value={l} checked={lang === l} onChange={() => setLang(l)} className="peer sr-only" />
                <span lang={l} className={cn(pill, "text-center")}>
                  {LANGUAGE_NAMES[l].native}
                </span>
              </label>
            ))}
          </div>
          <p id="lang-hint" className="mt-2 text-xs text-neutral-500">
            {strings.languageHint}
          </p>
          <FieldError id="lang" show={invalid.lang} strings={strings} />
        </fieldset>

        <fieldset aria-describedby={describe("category")}>
          <legend className="text-sm font-medium text-white">{strings.section}</legend>
          <div className={cn("mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4", invalid.category && "rounded-lg ring-2 ring-red-500 ring-offset-4 ring-offset-neutral-900")}>
            {CATEGORIES.map((c) => (
              <label key={c} className="relative">
                <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)} className="peer sr-only" />
                <span className={cn(pill, "text-center")}>{categoryLabels[c]}</span>
              </label>
            ))}
          </div>
          <FieldError id="category" show={invalid.category} strings={strings} />
        </fieldset>

        <Field id="title" label={strings.headline} count={`${title.length}/${LIMITS.title.max}`} strings={strings} invalid={invalid.title}>
          <Input
            id="title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={LIMITS.title.max}
            lang={lang}
            aria-invalid={invalid.title}
            aria-describedby={describe("title")}
            className="h-11 text-base"
          />
        </Field>

        <Field id="summary" label={strings.summary} hint={strings.summaryHint} count={`${summary.length}/${LIMITS.summary.max}`} strings={strings} invalid={invalid.summary}>
          <Textarea
            id="summary"
            name="summary"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            maxLength={LIMITS.summary.max}
            lang={lang}
            aria-invalid={invalid.summary}
            aria-describedby={describe("summary", true)}
          />
        </Field>

        <Field id="body" label={strings.body} hint={strings.bodyHint} strings={strings} invalid={invalid.body}>
          <Textarea
            id="body"
            name="body"
            rows={12}
            defaultValue={story?.body}
            maxLength={LIMITS.body.max}
            lang={lang}
            aria-invalid={invalid.body}
            aria-describedby={describe("body", true)}
          />
        </Field>

        <Field id="author" label={strings.author} strings={strings} invalid={invalid.author}>
          <Input
            id="author"
            name="author"
            defaultValue={story?.author}
            maxLength={LIMITS.author.max}
            autoComplete="name"
            aria-invalid={invalid.author}
            aria-describedby={describe("author")}
            wrapperClassName="sm:max-w-sm"
          />
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="imageFile" label={strings.photo} hint={strings.photoHint} strings={strings} invalid={invalid.imageFile}>
            <div className="flex items-center gap-2">
              <ImagePlus className="h-5 w-5 shrink-0 text-sky-400" aria-hidden />
              <Input
                id="imageFile"
                name="imageFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => choosePhoto(e.target)}
                aria-invalid={invalid.imageFile}
                aria-describedby={describe("imageFile", true)}
                wrapperClassName="w-full"
                className="cursor-pointer py-1.5"
              />
            </div>
          </Field>
          <Field id="imageUrl" label={strings.photoUrl} hint={strings.photoUrlHint} strings={strings} invalid={invalid.imageUrl}>
            <Input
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
            />
          </Field>
        </div>

        {story?.image ? (
          <div className="-mt-3 space-y-1">
            <p className="text-xs text-neutral-500">{strings.currentPhoto}</p>
            <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-neutral-300">
              <input type="checkbox" name="removePhoto" checked={removePhoto} onChange={(e) => setRemovePhoto(e.target.checked)} className="h-4 w-4 accent-sky-500" />
              {strings.removePhoto}
            </label>
          </div>
        ) : null}

        <div className="border-t border-white/10 pt-6">
          <button
            type="submit"
            disabled={pending}
            className="group/btn relative block h-11 w-full rounded-md bg-gradient-to-br from-zinc-900 to-zinc-900 font-semibold text-white shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] transition hover:from-zinc-800 disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:px-10"
          >
            {story ? (pending ? strings.saving : strings.save) : pending ? strings.publishing : strings.publish}
            <BottomGradient />
          </button>
        </div>
      </form>

      <aside className="lg:col-span-5" aria-label={strings.preview}>
        <div className="lg:sticky lg:top-24">
          <p className="text-sm font-medium text-white">{strings.preview}</p>
          <p className="text-xs text-neutral-500">{strings.previewNote}</p>
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black p-3" lang={lang}>
            <NewsImage key={previewSrc ?? "none"} src={previewSrc} alt="" source={siteName} className="aspect-[16/10] rounded-xl" />
            <div className="p-2">
              <p className="mt-3 text-xs font-semibold tracking-wide text-sky-400 uppercase">{category ? categoryLabels[category] : strings.chooseSection}</p>
              <p className={cn("headline mt-1 text-2xl leading-tight text-zinc-100", !title && "text-zinc-600")}>{title || strings.previewEmpty}</p>
              {summary ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-400">{summary}</p> : null}
              <p className="mt-3 text-xs text-zinc-500">{siteName}</p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

/** The title and description each edition hands to search engines and social apps, like a search result. */
function EditionMetas({ metas, strings }: { metas: EditionMeta[]; strings: NewsroomStrings }) {
  return (
    <section aria-labelledby="edition-metas" className="mt-5 border-t border-emerald-500/20 pt-4">
      <h2 id="edition-metas" className="text-sm font-semibold text-white">
        {strings.metasTitle}
      </h2>
      <p className="text-xs text-neutral-400">{strings.metasNote}</p>
      <ul className="mt-3 grid gap-3 lg:grid-cols-3">
        {metas.map((meta) => (
          <li key={meta.lang} lang={meta.lang} className="rounded-lg border border-white/10 bg-neutral-950/70 p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-neutral-200">{LANGUAGE_NAMES[meta.lang].native}</span>
              <span className="flex gap-1">
                {meta.custom ? <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300">{strings.metaCustom}</span> : null}
                {meta.original ? <span className="rounded bg-white/10 px-1.5 py-0.5 text-neutral-300">{strings.metaOriginal}</span> : null}
              </span>
            </div>
            <Link href={meta.path} target="_blank" className="mt-2 block truncate text-xs text-emerald-300 hover:underline" dir="ltr">
              {decodeURI(meta.path)}
            </Link>
            <p className="mt-1 line-clamp-2 font-medium leading-snug text-sky-300">{meta.title}</p>
            <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-neutral-400">{meta.description}</p>
            {meta.translated ? null : (
              <p lang="en" className="mt-2 text-xs text-amber-300">
                {strings.metaPending}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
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
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-4">
        <Label htmlFor={id}>{label}</Label>
        {count ? <span className="text-xs text-neutral-500 tabular-nums">{count}</span> : null}
      </div>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-neutral-500">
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
    <p id={`${id}-error`} className="text-sm font-medium text-red-400">
      {strings.errors[id]}
    </p>
  );
}
