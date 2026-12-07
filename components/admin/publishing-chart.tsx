"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { WeekRow } from "@/lib/admin/dashboard";
import { LANGUAGE_NAMES, type Locale } from "@/lib/i18n";

/*
 * Stack order, bottom to top: Hindi, English, Punjabi. Amber (Hindi) and crimson
 * (Punjabi) are close for red-green colour blindness, so sky (English) sits between them.
 */
const STACK: readonly Locale[] = ["hi", "en", "pa"];

const config = {
  en: { label: LANGUAGE_NAMES.en.english, color: "var(--chart-1)" },
  hi: { label: LANGUAGE_NAMES.hi.english, color: "var(--chart-2)" },
  pa: { label: LANGUAGE_NAMES.pa.english, color: "var(--chart-3)" },
} satisfies ChartConfig;

const BAR_RADIUS = 4;

/** Stories published per week, stacked by language. */
export function PublishingChart({ data }: { data: WeekRow[] }) {
  return (
    <>
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
          <ChartTooltip cursor={{ fillOpacity: 0.4 }} content={<ChartTooltipContent labelFormatter={(label) => `Week of ${label}`} />} />
          <ChartLegend content={<ChartLegendContent />} />
          {STACK.map((lang, i) => (
            <Bar
              key={lang}
              dataKey={lang}
              stackId="stories"
              fill={`var(--color-${lang})`}
              // A thin ring in the card colour keeps neighbouring segments apart.
              stroke="var(--card)"
              strokeWidth={2}
              radius={i === STACK.length - 1 ? [BAR_RADIUS, BAR_RADIUS, 0, 0] : 0}
              maxBarSize={36}
            />
          ))}
        </BarChart>
      </ChartContainer>
      <table className="sr-only">
        <caption>Stories published per week, by language</caption>
        <thead>
          <tr>
            <th scope="col">Week of</th>
            {STACK.map((lang) => (
              <th key={lang} scope="col">
                {config[lang].label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.week}>
              <th scope="row">{row.label}</th>
              {STACK.map((lang) => (
                <td key={lang}>{row[lang]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
