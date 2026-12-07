import { TriangleAlert } from "lucide-react";

/** Shown in place of a dashboard page when the stories can't be read from the database. */
export function LoadError() {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-5 py-4 text-sm text-red-200">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>The stories could not be loaded from the database. Check the connection and reload the page.</p>
    </div>
  );
}
