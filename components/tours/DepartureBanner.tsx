import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mountains, UsersThree } from "@phosphor-icons/react/dist/ssr";
import type { Dictionary, Locale } from "@/app/[lang]/dictionaries";
import EventPrice from "@/components/events/EventPrice";
import HideAfterDate from "@/components/tours/HideAfterDate";
import { featuredDeparture } from "@/lib/featured-departure";
import { intlLocale } from "@/lib/format-date";
import { tourSlugFor } from "@/lib/tours-i18n";

/** Day, weekday, month and year of an ISO date, in the page's language. */
function dateParts(iso: string, lang: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intlLocale(lang), { timeZone: "UTC", ...o }).format(d);
  return {
    weekday: f({ weekday: "short" }),
    day: f({ day: "2-digit" }),
    month: f({ month: "short" }),
    year: f({ year: "numeric" }),
    full: f({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  };
}

/**
 * "New departure" card, directly under the hero of every tour and blog page
 * (lib/featured-departure.ts). Drawn as a departure ticket: a tear-off date
 * stub, the trip, the route, and the two landscapes the trip joins -- the
 * Toubkal summit and the Erg Chebbi dunes -- split on a diagonal.
 *
 * Under the hero rather than above it: the header is fixed over the hero, so
 * anything above would sit behind it.
 */
export default function DepartureBanner({
  lang,
  dict,
  currentTourSlug,
}: {
  lang: Locale;
  dict: Dictionary;
  /** On the announced trip's own page the card points at the departures page instead. */
  currentTourSlug?: string;
}) {
  const dep = featuredDeparture();
  if (!dep) return null;
  const t = dict.departureBanner;
  const href =
    currentTourSlug === dep.tourSlug
      ? `/${lang}/events/morocco-highlights-8day-departures`
      : `/${lang}/tours/${tourSlugFor(lang, dep.tourSlug)}`;
  const [before, after] = t.from.split("{price}");
  const date = dateParts(dep.date, lang);

  return (
    <HideAfterDate date={dep.date}>
      <div role="region" aria-label={t.aria} className={`mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8 ${currentTourSlug ? "pb-8 sm:pb-10" : ""}`}>
        <Link
          href={href}
          className="group relative grid grid-cols-[auto_1fr] overflow-hidden rounded-[6px] bg-indigo-deep text-white shadow-[0_18px_40px_-18px_rgba(27,38,69,0.55)] ring-1 ring-indigo-deep/10 transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sunset lg:grid-cols-[auto_1fr_minmax(0,34%)]"
        >
          {/* Tear-off date stub. The dashed edge and the two notches make it read as a ticket. */}
          <div className="relative flex w-24 flex-col items-center justify-center bg-sunset px-3 py-5 text-center sm:w-32 sm:py-6">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/85">{date.weekday}</span>
            <time dateTime={dep.date} className="font-display text-5xl font-semibold leading-none tabular-nums sm:text-6xl">
              {date.day}
            </time>
            <span className="mt-1 text-sm font-semibold uppercase tracking-[0.12em]">{date.month}</span>
            <span className="text-xs text-white/80 tabular-nums">{date.year}</span>
            <span aria-hidden="true" className="absolute inset-y-3 end-0 border-e-2 border-dashed border-indigo-deep/35" />
            <span aria-hidden="true" className="absolute -top-2 -end-2 h-4 w-4 rounded-full bg-background" />
            <span aria-hidden="true" className="absolute -bottom-2 -end-2 h-4 w-4 rounded-full bg-background" />
          </div>

          <div className="flex min-w-0 flex-col justify-center gap-2 px-5 py-5 sm:px-8 sm:py-6">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">
              <span className="sr-only">{date.full} · </span>
              {t.label}
            </span>
            <p className="font-display text-2xl font-semibold leading-tight sm:text-3xl lg:text-[2.1rem]">{t.trip}</p>
            <p className="flex items-center gap-2 text-sm text-white/70">
              <Mountains className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.route}</span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
              <span className="text-sm text-white/80">
                {before}
                <strong className="text-lg font-semibold text-white">
                  <EventPrice eur={dep.price} />
                </strong>
                {after}
              </span>
              <span className="flex items-center gap-1.5 text-sm text-white/70">
                <UsersThree className="h-4 w-4" aria-hidden="true" />
                {t.seats.replace("{count}", String(dep.seats))}
              </span>
              <span className="inline-flex items-center gap-2 rounded-[4px] bg-white px-4 py-2 text-sm font-semibold text-indigo-deep transition-colors group-hover:bg-sand sm:ms-auto">
                {t.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </div>

          {/* The two ends of the trip, snow and sand, meeting on a diagonal. Desktop only. */}
          <div className="relative hidden lg:block">
            <Image src="/gallery/toubkal-summit-panorama-ridges.jpg" alt={t.trip} fill sizes="34vw" className="object-cover [clip-path:polygon(0_0,100%_0,100%_38%,0_72%)]" />
            <Image src="/gallery/merzouga-erg-chebbi-dune-ridge-wide.jpg" alt={t.route} fill sizes="34vw" className="object-cover [clip-path:polygon(0_72%,100%_38%,100%_100%,0_100%)]" />
            <div className="absolute inset-y-0 start-0 w-24 bg-gradient-to-r from-indigo-deep to-transparent rtl:bg-gradient-to-l" />
          </div>
        </Link>
      </div>
    </HideAfterDate>
  );
}
