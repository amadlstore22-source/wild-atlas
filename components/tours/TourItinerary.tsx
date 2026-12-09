"use client";
import { useState } from "react";
import { CaretDown, ForkKnife, Bed, Car, PersonSimpleWalk, Path, TrendUp } from "@phosphor-icons/react";
import type { ItineraryDay } from "@/lib/tours";
import type { Dictionary } from "@/app/[lang]/dictionaries";

/** Compact "B,L,D" meal code → a readable, translated label. */
function mealsLabel(code: string, dict: Pick<Dictionary, "tourDetail">): string {
  const map: Record<string, string> = {
    B: dict.tourDetail.mealBreakfast,
    L: dict.tourDetail.mealLunch,
    D: dict.tourDetail.mealDinner,
  };
  const parts = code
    .split(",")
    .map((c) => map[c.trim().toUpperCase()])
    .filter(Boolean);
  return parts.length ? parts.join(" · ") : code;
}

function Chip({ icon: Icon, children }: { icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-ink-soft bg-surface-sunk/60 px-3 py-1.5 rounded-[3px]">
      <Icon className="w-3.5 h-3.5 text-saffron" /> {children}
    </span>
  );
}

export default function TourItinerary({ itinerary, dict }: { itinerary: ItineraryDay[]; dict: Pick<Dictionary, "tourDetail"> }) {
  const [openDay, setOpenDay] = useState<number>(1);
  if (!itinerary.length) return null;

  return (
    <section>
      <h2 className="font-display text-ink text-3xl font-bold mb-6 reveal-up">{dict.tourDetail.dayByDayItinerary}</h2>
      <div className="space-y-3">
        {itinerary.map((day) => {
          const isOpen = openDay === day.day;
          return (
            <div
              key={day.day}
              className={`rounded-[4px] border transition-[border-color,box-shadow] duration-200 overflow-hidden reveal-up stagger-child ${
                isOpen ? "border-indigo/30 shadow-sm" : "border-rule"
              }`}
              style={{ animationDelay: `${(day.day - 1) * 70}ms` }}
            >
              <button
                type="button"
                onClick={() => setOpenDay(isOpen ? -1 : day.day)}
                aria-expanded={isOpen}
                aria-controls={`itinerary-day-${day.day}`}
                className="w-full flex items-center gap-4 p-5 text-left hover:bg-surface-sunk/30 transition-colors"
              >
                <span className={`w-10 h-10 rounded-[3px] flex items-center justify-center font-bold text-sm shrink-0 transition-colors duration-200 ${
                  isOpen ? "bg-indigo text-white shadow-sm" : "bg-surface-sunk text-ink-soft"
                }`}>
                  {day.day}
                </span>
                <span className="flex-1 min-w-0 block">
                  <span className="block font-semibold text-ink text-sm leading-snug">{day.title}</span>
                </span>
                <CaretDown className={`w-5 h-5 text-ink-muted shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Every day is in the HTML; closed days are only `hidden`.
                  Until 2026-12-09 closed days were not rendered at all, so the
                  server HTML carried day 1 and nothing else: crawlers that do
                  not run JavaScript (AI search bots) read 1 day of a 15-day
                  trek. See __tests__/components/itinerary-in-html.test.tsx. */}
              <div id={`itinerary-day-${day.day}`} hidden={!isOpen} className="px-5 pb-5">
                <div className="pl-14">
                  <p className="text-ink-soft text-sm leading-relaxed mb-4">{day.description}</p>
                  <div className="flex flex-wrap gap-3">
                    {day.walking && <Chip icon={PersonSimpleWalk}>{day.walking}</Chip>}
                    {day.driving && <Chip icon={Car}>{day.driving}</Chip>}
                    {day.distance && <Chip icon={Path}>{day.distance}</Chip>}
                    {day.ascent && <Chip icon={TrendUp}>{day.ascent}</Chip>}
                    {/* Every tour now carries explicit per-day data, so each
                        chip renders only when its fact actually applies — no
                        more blanket "meals/accommodation included" on days that
                        have neither. */}
                    {day.meals && <Chip icon={ForkKnife}>{mealsLabel(day.meals, dict)}</Chip>}
                    {day.stay && <Chip icon={Bed}>{day.stay}</Chip>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
