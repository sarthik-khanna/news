"use client";

import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { deleteStory } from "@/app/[lang]/newsroom/actions";
import type { Locale } from "@/lib/i18n";

interface DeleteStoryProps {
  id: string;
  uiLang: Locale;
  label: string;
  /** Already filled in with the story's headline. */
  confirmText: string;
}

/** Delete button that asks first, because a deleted story can't be brought back. */
export function DeleteStory({ id, uiLang, label, confirmText }: DeleteStoryProps) {
  return (
    <form
      action={deleteStory}
      onSubmit={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="ui" value={uiLang} />
      <DeleteButton label={label} />
    </form>
  );
}

function DeleteButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1.5 border border-rule px-2.5 py-1 text-sm font-semibold text-slate transition-colors hover:border-crimson hover:text-crimson disabled:opacity-50"
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden />
      {label}
    </button>
  );
}
