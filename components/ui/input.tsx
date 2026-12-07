"use client";

// Aceternity UI — Input from the Signup Form (https://ui.aceternity.com/components/signup-form):
// a shadcn input wrapped in a radial glow that follows the pointer. Textarea uses the same glow.
import { useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";

const GLOW_RADIUS = 100;

const fieldClass =
  "shadow-input flex w-full rounded-md border-none bg-gray-50 px-3 py-2 text-sm text-black transition duration-400 group-hover/input:shadow-none placeholder:text-neutral-400 focus-visible:ring-[2px] focus-visible:ring-neutral-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-800 dark:text-white dark:shadow-[0px_0px_1px_1px_#404040] dark:placeholder:text-neutral-500 dark:focus-visible:ring-neutral-600 aria-[invalid=true]:ring-[2px] aria-[invalid=true]:ring-red-500";

function Glow({ children, className }: { children: ReactNode; className?: string }) {
  const [visible, setVisible] = useState(false);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const background = useMotionTemplate`radial-gradient(${visible ? `${GLOW_RADIUS}px` : "0px"} circle at ${mouseX}px ${mouseY}px, #3b82f6, transparent 80%)`;

  function handleMouseMove({ currentTarget, clientX, clientY }: MouseEvent<HTMLDivElement>) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <motion.div
      style={{ background }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      className={cn("group/input rounded-lg p-[2px] transition duration-300", className)}
    >
      {children}
    </motion.div>
  );
}

export function Input({ className, wrapperClassName, ...props }: ComponentProps<"input"> & { wrapperClassName?: string }) {
  return (
    <Glow className={wrapperClassName}>
      <input
        className={cn(
          fieldClass,
          "h-10 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-neutral-700 dark:file:text-neutral-200",
          className,
        )}
        {...props}
      />
    </Glow>
  );
}

export function Textarea({ className, wrapperClassName, ...props }: ComponentProps<"textarea"> & { wrapperClassName?: string }) {
  return (
    <Glow className={wrapperClassName}>
      <textarea className={cn(fieldClass, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />
    </Glow>
  );
}
