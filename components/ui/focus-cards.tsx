"use client";

// Aceternity UI — Focus Cards (https://ui.aceternity.com/components/focus-cards).
// Adapted for news: each card links to a story and keeps its headline visible
// (touch screens have no hover); hovering one card blurs the others.
import Link from "next/link";
import { memo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { NewsImage } from "@/components/news/client-bits";
import { cn } from "@/lib/utils";

export interface FocusCard {
  id: string;
  href: string;
  title: string;
  image: string | null;
  source: string;
  meta?: ReactNode;
}

interface CardProps {
  card: FocusCard;
  index: number;
  hovered: number | null;
  setHovered: Dispatch<SetStateAction<number | null>>;
}

const Card = memo(function Card({ card, index, hovered, setHovered }: CardProps) {
  return (
    <div
      onMouseEnter={() => setHovered(index)}
      onMouseLeave={() => setHovered(null)}
      onFocus={() => setHovered(index)}
      onBlur={() => setHovered(null)}
      className={cn(
        "relative h-72 w-full overflow-hidden rounded-lg bg-neutral-900 transition-all duration-300 ease-out md:h-96",
        hovered !== null && hovered !== index && "scale-[0.98] blur-sm",
      )}
    >
      <NewsImage src={card.image} alt="" source={card.source} className="absolute inset-0 h-full" imgClassName="object-cover" />
      <div
        className={cn(
          "absolute inset-0 bg-black/50 transition-opacity duration-300",
          hovered === index ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent px-4 pt-20 pb-6">
        <h3 className="headline line-clamp-4 bg-gradient-to-b from-neutral-50 to-neutral-200 bg-clip-text text-xl leading-snug text-transparent md:text-2xl">
          <Link href={card.href} className="after:absolute after:inset-0 after:content-['']">
            {card.title}
          </Link>
        </h3>
        {card.meta ? <div className="mt-2 text-xs text-white/70">{card.meta}</div> : null}
      </div>
    </div>
  );
});

export function FocusCards({ cards, className }: { cards: FocusCard[]; className?: string }) {
  const [hovered, setHovered] = useState<number | null>(null);
  return (
    <div className={cn("grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {cards.map((card, index) => (
        <Card key={card.id} card={card} index={index} hovered={hovered} setHovered={setHovered} />
      ))}
    </div>
  );
}
