import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { programImages } from "@/lib/images";
import { useContent } from "@/lib/admin/context";

const ease = [0.22, 1, 0.36, 1] as const;

/** The foundation's three pillars, each linked to its programme page. */
const PILLARS = [
  {
    slug: "health-wellness",
    title: "Health",
    desc: "Promoting physical, mental, and social well-being through inclusive and accessible health services and opportunities for all.",
  },
  {
    slug: "education",
    title: "Education",
    desc: "Promoting inclusive and accessible learning through creative approaches that embrace different abilities and ways of learning.",
  },
  {
    slug: "adaptive-sports",
    title: "Adaptive Sports & Mobility",
    desc: "Empowering athletes and communities through adaptive sports, outdoor adventure, recreation, and inclusive activities.",
  },
];

export function ProgramsGrid() {
  const { programs } = useContent();
  const [active, setActive] = useState(0);

  const pillars = PILLARS.map((p) => {
    const program = programs.find((x) => x.slug === p.slug && x.published !== false);
    return { ...p, image: program?.image || programImages[p.slug] };
  });
  const current = pillars[active];

  return (
    <section className="py-24 md:py-32 bg-sand">
      <div className="shell">
        <SectionHeading
          align="left"
          eyebrow="Our work"
          title={
            <>
              Three transformative <span className="serif-em">pillars.</span>
            </>
          }
          subtitle="We focus on three transformative pillars: health, education, and adaptive sports & mobility."
          action={
            <Link to="/programs" className="btn-pill btn-outline">
              See all our work <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        {/* Desktop — interactive index with a live photo preview */}
        <div className="hidden lg:grid grid-cols-12 gap-12">
          <ol className="col-span-7 border-t border-ink/15">
            {pillars.map((p, i) => {
              const on = i === active;
              return (
                <li key={p.slug} className="border-b border-ink/15">
                  <Link
                    to="/programs/$slug"
                    params={{ slug: p.slug }}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className="group grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 py-8"
                  >
                    <span
                      className={`font-mono-stat text-sm transition-colors ${on ? "text-accent-ink" : "text-text/40"}`}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <span
                        className={`block font-display text-[2.25rem] leading-tight tracking-[-0.02em] transition-colors duration-300 ${
                          on ? "text-ink" : "text-ink/45"
                        }`}
                      >
                        {p.title}
                      </span>
                      <span
                        className={`grid transition-[grid-template-rows,opacity] duration-500 ${
                          on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <span className="overflow-hidden">
                          <span className="block pt-3 text-text/70 max-w-lg leading-relaxed">
                            {p.desc}
                          </span>
                        </span>
                      </span>
                    </span>
                    <span
                      className={`grid h-12 w-12 place-items-center rounded-full border transition-all duration-300 ${
                        on ? "bg-ink border-ink text-white" : "border-ink/20 text-ink/50"
                      }`}
                    >
                      <ArrowUpRight className="h-5 w-5 transition-transform group-hover:rotate-45" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>

          <div className="col-span-5">
            <div className="sticky top-[calc(var(--header-h)+2rem)]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-plum">
                <AnimatePresence initial={false}>
                  <motion.img
                    key={current.slug}
                    src={current.image}
                    alt={current.title}
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7, ease }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile & tablet — cards */}
        <div className="lg:hidden grid sm:grid-cols-2 md:grid-cols-3 gap-5">
          {pillars.map((p, i) => (
            <Link
              key={p.slug}
              to="/programs/$slug"
              params={{ slug: p.slug }}
              className="group block overflow-hidden rounded-[1.5rem] bg-white"
            >
              <div className="aspect-[4/3] overflow-hidden bg-plum">
                <img
                  src={p.image}
                  alt={p.title}
                  loading="lazy"
                  className="zoom-img h-full w-full object-cover"
                />
              </div>
              <div className="p-6">
                <span className="font-mono-stat text-sm text-accent-ink">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 font-display text-2xl text-ink">{p.title}</h3>
                <p className="mt-2 text-text/70 leading-relaxed">{p.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
