import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// Aceternity UI — Label from the Signup Form (shadcn label styles, plain <label> instead of Radix).
export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("text-sm leading-none font-medium text-black dark:text-white", className)} {...props} />;
}

/** Label + field stack used throughout the Signup Form. */
export function LabelInputContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex w-full flex-col space-y-2", className)}>{children}</div>;
}

/** The cyan/indigo underline that lights up on button hover in the Signup Form. Needs `group/btn` on the button. */
export function BottomGradient() {
  return (
    <>
      <span className="absolute inset-x-0 -bottom-px block h-px w-full bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-0 transition duration-500 group-hover/btn:opacity-100" />
      <span className="absolute inset-x-10 -bottom-px mx-auto block h-px w-1/2 bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-0 blur-sm transition duration-500 group-hover/btn:opacity-100" />
    </>
  );
}
