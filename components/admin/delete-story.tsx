"use client";

import { useState, useTransition, type MouseEvent } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { deleteStory } from "@/app/admin/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { fill } from "@/lib/i18n";
import type { NewsroomStrings } from "@/lib/newsroom/strings";

export type DeleteStoryStrings = Pick<NewsroomStrings, "delete" | "deleteTitle" | "deleteDescription" | "cancel" | "deleting" | "deleteFailed">;

interface DeleteStoryProps {
  id: string;
  /** The story's headline, shown in the dialog so the admin knows which story goes. */
  title: string;
  strings: DeleteStoryStrings;
}

/** Delete button that asks first in a dialog, because a deleted story can't be brought back. */
export function DeleteStory({ id, title, strings }: DeleteStoryProps) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function onOpenChange(next: boolean) {
    // Don't let Escape or a click outside close it halfway through a delete.
    if (pending) return;
    setOpen(next);
    if (next) setFailed(false);
  }

  function confirm(event: MouseEvent) {
    // Keep the dialog open until the server answers.
    event.preventDefault();
    setFailed(false);
    startTransition(async () => {
      const result = await deleteStory(id);
      if (result.ok) setOpen(false);
      else setFailed(true);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:bg-destructive/15 hover:text-red-300">
          <Trash2 aria-hidden />
          {strings.delete}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/15 text-red-300">
            <Trash2 aria-hidden />
          </AlertDialogMedia>
          <AlertDialogTitle>{strings.deleteTitle}</AlertDialogTitle>
          <AlertDialogDescription>{fill(strings.deleteDescription, { title })}</AlertDialogDescription>
        </AlertDialogHeader>
        {failed ? (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-red-200">
            {strings.deleteFailed}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{strings.cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={confirm} disabled={pending} aria-busy={pending}>
            {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
            {pending ? strings.deleting : strings.delete}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
