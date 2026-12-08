import { RiverMark } from "@/components/news/primitives";
import { cn } from "@/lib/utils";

interface AdminBrandProps {
  size?: "md" | "lg";
  className?: string;
  /** Extra classes for the name, e.g. to hide it when the sidebar collapses to icons. */
  nameClassName?: string;
}

/** The site logo for the admin area: the five-river mark on a tile, then the name. */
export function AdminBrand({ size = "md", className, nameClassName }: AdminBrandProps) {
  const large = size === "lg";
  return (
    <span className={cn("inline-flex items-center", large ? "gap-4" : "gap-2.5", className)}>
      <span
        className={cn(
          "flex shrink-0 items-end justify-center rounded-xl border border-white/10 bg-gradient-to-br from-sky-500/25 to-indigo-500/10",
          large ? "h-16 w-16 pb-3.5" : "h-8 w-8 rounded-lg pb-2",
        )}
      >
        <RiverMark className={cn(large ? "h-8 [&>span]:w-1.5" : "h-4 [&>span]:w-[3px]")} />
      </span>
      <span className={cn("headline-tight text-white", large ? "text-6xl leading-none" : "text-xl", nameClassName)}>Taran Updates</span>
    </span>
  );
}
