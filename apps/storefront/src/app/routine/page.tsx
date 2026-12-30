import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, BookOpen } from 'lucide-react';
import { getProductFrameBg } from '@/lib/product-photos';
import { canonicalUrl, getSiteUrl } from '@/lib/site-url';
import { Breadcrumbs } from '@/components/Breadcrumbs';

const siteUrl = getSiteUrl();
const ROUTINE_TITLE = 'Day 1–21 Phitkari Personal Care Routine';
const ROUTINE_DESC =
  'Follow a calm 21-day routine for potassium alum (phitkari) roll-on sticks, body deo bars, and spray deo—covering patch tests and humid-weather care.';
const ROUTINE_OG = `${siteUrl}/images/og/og-guides.jpg`;

export const metadata: Metadata = {
  title: ROUTINE_TITLE,
  description: ROUTINE_DESC,
  alternates: {
    canonical: canonicalUrl('/routine'),
  },
  openGraph: {
    title: `${ROUTINE_TITLE} | Alumist`,
    description: ROUTINE_DESC,
    url: canonicalUrl('/routine'),
    type: 'website',
    locale: 'en_IN',
    siteName: 'Alumist',
    images: [{ url: ROUTINE_OG, width: 1200, height: 630, alt: 'Alumist Day 1 to 21 phitkari care routine' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${ROUTINE_TITLE} | Alumist`,
    description: ROUTINE_DESC,
    images: [{ url: ROUTINE_OG, alt: 'Alumist Day 1 to 21 phitkari care routine' }],
  },
};

interface RoutineDay {
  day: number;
  title: string;
  steps: string;
  tip: string;
}

interface RoutineWeek {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  bg: string;
  text: '#FFFFFF' | '#0B0B0F';
  days: RoutineDay[];
}

const VISUAL_MILESTONES = [
  {
    day: 'Day 1',
    label: 'Patch test',
    image: '/images/products/roll-on-aloe.webp',
    alt: 'Alumist Aloe Vera Crystal Roll-On Stick beside fresh aloe slices',
  },
  {
    day: 'Day 7',
    label: 'Rinse & air-dry',
    image: '/images/products/roll-on-crystal.webp',
    alt: 'Alumist Crystal Roll-On Stick beside raw alum crystals',
  },
  {
    day: 'Day 14',
    label: 'Dry storage',
    image: '/images/products/body-deo-bar.webp',
    alt: 'Alumist Alum Body Deo Bar and carton on stone',
  },
  {
    day: 'Day 21',
    label: 'Full minimal shelf',
    image: '/images/products/spray-deo.webp',
    alt: 'Alumist Alum Spray Deo bottle spraying a fine mineral mist',
  },
];

const ROUTINE_WEEKS: RoutineWeek[] = [
  {
    id: 'week-1',
    label: 'Week 1 · Days 1–7',
    title: 'Patch test & start calmly',
    subtitle:
      'Focus on checking skin comfort on a small test spot before applying any new product to both underarms every day.',
    image: '/images/routine/day-01.webp',
    imageAlt: 'Inner forearm beside an unbranded matte white crystal alum stick for patch testing',
    bg: '#1F5BFF',
    text: '#FFFFFF',
    days: [
      {
        day: 1,
        title: 'Pick your discreet patch-test spot',
        steps:
          'Choose a quarter-sized area on the inside of your forearm or the bend of your elbow. Lightly dampen the Crystal Roll-On Stick tip and glide gently once—or apply one light mist of Alum Spray Deo. Keep the rest of your routine unchanged.',
        tip: 'Test only one new product per spot so you can tell which one causes any reaction.',
      },
      {
        day: 2,
        title: 'Repeat twice & inspect lighting',
        steps:
          'Apply the product lightly to the exact same forearm or elbow patch morning and evening. Check the area in good light for redness, itching, stinging, swelling, or tightness.',
        tip: 'Rinse the stick tip briefly and pat dry before putting the cap back on.',
      },
      {
        day: 3,
        title: 'Set up dry storage spaces',
        steps:
          'Continue your twice-daily patch test. While you wait, set a slotted draining dish away from direct shower spray for your Body Deo Bar, and choose a dry counter outside the steamy shower zone for your crystal stick.',
        tip: 'Good airflow keeps solid mineral products firm and free from pitting.',
      },
      {
        day: 4,
        title: 'Check mid-week skin comfort',
        steps:
          'Repeat your patch-test application twice today. Look closely at the test area—if everything looks calm, continue normally. If redness, burning, or itching appears, stop immediately and wash off with plain water.',
        tip: 'Delayed sensitivity often shows up between days 4 and 10 rather than immediately.',
      },
      {
        day: 5,
        title: 'Keep drying habits consistent',
        steps:
          'Patch test morning and night. After your shower, practise running the bathroom exhaust fan or propping the door open for 20 to 30 minutes so humidity clears out.',
        tip: 'Avoid capping a crystal stick while droplets are still sitting on the base rim.',
      },
      {
        day: 6,
        title: 'Test the Body Deo Bar on a separate spot',
        steps:
          'Keep your stick/spray patch test going. If you also have the Body Deo Bar, lather briefly on a small separate spot on the opposite forearm, wait a short moment, rinse thoroughly with plain water, and pat dry.',
        tip: 'Do not overlap two products on the same patch-test zone.',
      },
      {
        day: 7,
        title: 'End of Week 1 skin check',
        steps:
          'Complete your day 7 patch-test check. If your skin feels calm with zero redness, stinging, or rash, keep going for up to 3 more days if you have sensitive skin—or prepare to begin underarm use tomorrow.',
        tip: 'Never rush a patch test right after heavy sun exposure or shaving.',
      },
    ],
  },
  {
    id: 'week-2',
    label: 'Week 2 · Days 8–14',
    title: 'Build your morning habit',
    subtitle:
      'Move into clean, post-shower application with light pressure, natural perspiration expectations, and quick drying habits.',
    image: '/images/routine/day-07.webp',
    imageAlt: 'Crystal alum roll-on stick uncapped next to a clean white cotton towel',
    bg: '#00875A',
    text: '#FFFFFF',
    days: [
      {
        day: 8,
        title: 'First calm post-shower glide',
        steps:
          'Shower as usual and rinse thoroughly. Lightly dampen the crystal stick tip with clean tap water—slick, not dripping—and make a few gentle passes over clean underarms. Air-dry for a minute before dressing.',
        tip: 'Avoid scrubbing hard; pressure can irritate thin underarm skin.',
      },
      {
        day: 9,
        title: 'Notice deodorant vs. antiperspirant feel',
        steps:
          'Apply onto clean skin right after bathing. Remember that potassium alum does not block sweat ducts, so you will still perspire naturally when stepping into warm weather—focus on surface odour control instead of zero wetness.',
        tip: 'Pair with breathable cotton clothing on long humid commutes.',
      },
      {
        day: 10,
        title: 'Finish the full 10-day sensitive-skin check',
        steps:
          'Repeat your clean morning application. Rinse the crystal tip under running water, blot dry with a clean cloth, and leave uncapped for 10 to 15 minutes while you get dressed.',
        tip: 'Keep a firm grip when handling a wet crystal over ceramic tiles.',
      },
      {
        day: 11,
        title: 'Add the Body Deo Bar in the shower',
        steps:
          'Use the Alum Body Deo Bar on wet skin during your morning shower, massage briefly, and rinse thoroughly with plain water. Immediately return the bar to its slotted draining dish outside the showerhead stream.',
        tip: 'Skip applying the crystal stick if skin feels freshly abraded or irritated.',
      },
      {
        day: 12,
        title: 'Skip right after shaving or waxing',
        steps:
          'If you shave or wax today, let skin calm down first before gliding on mineral salt—tiny microscopic nicks can sting when alum touches them. Resume gentle application once skin feels comfortable again.',
        tip: 'Gentle lukewarm rinses and clean towels go a long way on hair-removal days.',
      },
      {
        day: 13,
        title: 'Try touch-free Alum Spray Deo (optional)',
        steps:
          'If you prefer zero contact or have a busy morning, apply 2 to 3 light mists of Alum Spray Deo onto clean, dry underarms from about 15 cm away. Let air-dry before putting on fitted shirts.',
        tip: 'Avoid spraying toward eyes, face, or broken skin.',
      },
      {
        day: 14,
        title: 'Mid-journey check-in & wipe down',
        steps:
          'Wipe the plastic collar of your stick or the tip of your spray nozzle with a clean dry tissue to remove powdery salt drying residue. Check how comfortable your skin feels after a full week of daily use.',
        tip: 'If any dry buildup clogs a spray nozzle, rinse only the nozzle head in warm water.',
      },
    ],
  },
  {
    id: 'week-3',
    label: 'Week 3 · Days 15–21',
    title: 'Humidity care & steady routine',
    subtitle:
      'Fine-tune bar rotation, bag prep, and seasonal tweaks so your minimal three-product shelf stays effortless year-round.',
    image: '/images/routine/day-21.webp',
    imageAlt: 'Minimal sunlit shelf holding roll-on stick, solid body bar, and spray deo bottle',
    bg: '#FF8A00',
    text: '#0B0B0F',
    days: [
      {
        day: 15,
        title: 'Check your solid bar firmness',
        steps:
          'Pick up your Body Deo Bar and check its underside. If it feels soft from monsoon humidity, move the dish to a drier ventilated ledge outside the wet shower zone for the day.',
        tip: 'If you have a Pack of 3, swap in a second bar and let Bar A air-cure for a week.',
      },
      {
        day: 16,
        title: 'Prepare a tidy work or gym bag',
        steps:
          'Keep one bottle from your Alum Spray Deo Pack of 2 upright inside a dry pouch in your bag for clean post-workout refreshes—and wash or blot skin clean before reapplying midday.',
        tip: 'Never spray directly over heavy sweat buildup expecting it to act like perfume.',
      },
      {
        day: 17,
        title: 'Keep evening skin simple',
        steps:
          'Take a quick lukewarm shower after getting home to wash away daily sweat, dust, and surface mineral film. Let skin rest comfortably overnight with zero unnecessary heavy layers.',
        tip: 'Give irritated skin an immediate break rather than trying to push through.',
      },
      {
        day: 18,
        title: 'Plan ahead for travel days',
        steps:
          'Let your solid stick or body bar air-dry for at least an hour—ideally overnight—before packing inside a breathable cotton pouch or vented tin. Keep spare liquids capped tightly in a separate pouch.',
        tip: 'Unpack onto a dry sink shelf as soon as you reach your destination.',
      },
      {
        day: 19,
        title: 'Store backups outside the bathroom',
        steps:
          'Move any unopened spare bars from your Pack of 3 or backup roll-on sticks to a cool, dry bedroom drawer wrapped in breathable paper or their original carton—not sealed plastic under the sink.',
        tip: 'Cool, dry storage stops ambient condensation from spotting solid bars.',
      },
      {
        day: 20,
        title: 'Adjust for the season',
        steps:
          'Match your passes to the weather: lighter passes or fewer mists in cool, dry winter air; clean post-shower application and breathable cotton layers during peak summer heat or coastal humidity.',
        tip: 'Introduce any new stick variant (across all 12 options) with a fresh patch test first.',
      },
      {
        day: 21,
        title: 'Lock in your minimal shelf',
        steps:
          'By Day 21 you have a calm, repeatable habit: wash cleanly, apply lightly onto intact skin, dry every solid product between uses, and pause anytime skin asks for a break. Keep only what works comfortably for you.',
        tip: 'Stop using immediately and check with a doctor or dermatologist if persistent irritation occurs.',
      },
    ],
  },
];

export default function RoutinePage() {
  return (
    <div className="bg-white text-[#0B0B0F]">
      {/* Bold Hero */}
      <section className="bg-[#0B0B0F] py-14 text-white sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mb-5">
            <Breadcrumbs
              tone="light"
              items={[
                { name: 'Home', href: '/' },
                { name: 'Day 1–21 Routine', href: '/routine' },
              ]}
            />
          </div>
          <p className="inline-flex rounded-full bg-[#B6F000] px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
            Day 1–21 Routine
          </p>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-6xl">
            Three weeks with phitkari, day by day.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            A calm, practical 21-day guide covering patch testing, post-shower application, solid
            bar drying, spray deo convenience, and monsoon storage.
          </p>

          <div className="mt-7 flex flex-wrap gap-2.5">
            {ROUTINE_WEEKS.map((week) => (
              <a
                key={week.id}
                href={`#${week.id}`}
                className="inline-flex min-h-[44px] items-center rounded-full border border-white/25 bg-white/10 px-4 text-xs font-extrabold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#B6F000] hover:text-[#0B0B0F]"
              >
                {week.label}
              </a>
            ))}
          </div>

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[#B6F000]/40 bg-white/5 p-5 text-sm leading-relaxed text-white/90">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B6F000]" />
            <div>
              <p>
                <strong className="text-[#B6F000]">Patch-test first:</strong> Test any new product
                on a small patch of your inner forearm or bend of your elbow twice daily for 7 to
                10 days before routine underarm use. Never apply to freshly shaved, waxed, or
                broken skin.
              </p>
              <p className="mt-2 font-semibold text-white">
                Stop using immediately and rinse thoroughly with plain water if redness, itching,
                stinging, burning, or irritation occurs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Milestone Strip */}
      <section className="border-b border-black/10 bg-[#F5F5F7] py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]/70">
            Visual Journey · Day 1 to Day 21
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {VISUAL_MILESTONES.map((step) => (
              <figure key={step.day} className="overflow-hidden rounded-2xl bg-white shadow-sm">
                <div
                  className="relative aspect-square w-full overflow-hidden"
                  style={{ backgroundColor: getProductFrameBg(step.image) }}
                >
                  <Image
                    src={step.image}
                    alt={step.alt}
                    fill
                    sizes="(max-width: 767px) 50vw, 240px"
                    className="object-contain object-center"
                  />
                </div>
                <figcaption className="px-3 py-2.5 text-xs">
                  <span className="font-extrabold text-[#0B0B0F]">{step.day}</span>
                  <span className="text-[#0B0B0F]/65"> · {step.label}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Week-by-Week / Day-by-Day Sections */}
      <div className="mx-auto max-w-5xl space-y-16 px-4 py-14 sm:px-6 sm:py-20">
        {ROUTINE_WEEKS.map((week) => (
          <section key={week.id} id={week.id} className="scroll-mt-24">
            <div
              className="grid gap-6 overflow-hidden rounded-[2rem] p-6 sm:p-8 lg:grid-cols-12 lg:items-center"
              style={{ backgroundColor: week.bg, color: week.text }}
            >
              <div className="lg:col-span-7">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] opacity-85">
                  {week.label}
                </p>
                <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
                  {week.title}
                </h2>
                <p className="mt-2 max-w-2xl text-sm font-medium leading-relaxed opacity-90 sm:text-base">
                  {week.subtitle}
                </p>
              </div>
              <div className="lg:col-span-5">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 border-white/25 bg-black/10">
                  <Image
                    src={week.image}
                    alt={week.imageAlt}
                    fill
                    sizes="(max-width: 1023px) 100vw, 380px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            <ol className="mt-6 grid gap-4 md:grid-cols-2">
              {week.days.map((item) => (
                <li
                  key={item.day}
                  className="flex flex-col rounded-3xl border-2 border-[#0B0B0F] bg-white p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="inline-flex rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em]"
                      style={{ backgroundColor: week.bg, color: week.text }}
                    >
                      Day {item.day}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-extrabold text-[#0B0B0F]">
                    {item.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#0B0B0F]/80">
                    {item.steps}
                  </p>
                  <p className="mt-4 rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#0B0B0F]/80">
                    Tip: {item.tip}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ))}

        {/* Bottom CTA */}
        <section className="rounded-[2rem] bg-[#6B2BD9] p-7 text-white sm:p-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#B6F000]">
            Keep Reading
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
            Want the science and care details behind each step?
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            Explore our plain-language guides covering potassium alum chemistry, deodorants vs.
            antiperspirants, spray vs. stick formats, and humid-weather storage.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/guides"
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-[#B6F000] px-6 text-xs font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F]"
            >
              <BookOpen className="h-4 w-4" /> Care Guides
            </Link>
            <Link
              href="/#shop"
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-white px-6 text-xs font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F]"
            >
              Shop Lineup <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
