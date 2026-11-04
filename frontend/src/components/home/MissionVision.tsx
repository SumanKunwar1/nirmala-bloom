import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { imgs } from "@/lib/images";
import { useContent } from "@/lib/admin/context";

const values = [
  {
    label: "Inclusion & Equality",
    text: "Everyone deserves equal opportunities, participation, and a sense of belonging.",
  },
  {
    label: "Empowerment",
    text: "Building confidence, independence, leadership, and opportunities for everyone to reach their full potential.",
  },
  {
    label: "Players and People First",
    text: "Putting players and people at the heart of everything we do, prioritising their voices, needs, well-being, dignity, and opportunities.",
  },
  {
    label: "Lived Experience",
    text: "Valuing the voices, knowledge, and experiences of persons with disabilities and ensuring they lead, influence, and shape the decisions and programmes that affect their lives.",
  },
];

const ease = [0.22, 1, 0.36, 1] as const;

export function MissionVision() {
  const { about } = useContent();

  return (
    <section className="py-24 md:py-36">
      <div className="shell">
        {/* Statement */}
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-4">
            <div className="eyebrow">Our mission</div>
            <p className="mt-6 text-text/70 leading-relaxed max-w-sm">{about.mission}</p>
            <Link
              to="/about"
              className="group mt-6 inline-flex items-center gap-2 font-semibold text-ink"
            >
              <span className="link-draw">Read our story</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <motion.figure
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease }}
            className="lg:col-span-8"
          >
            <blockquote className="font-display text-ink text-2xl md:text-[2rem] leading-[1.35] tracking-[-0.01em]">
              &ldquo;My own childhood experience of exclusion connects me with those facing similar
              challenges. Society often equates disability with worthlessness, leading to social
              exclusion, with women facing even harsher discrimination. Motivated by the lack of
              change, I founded my organization to{" "}
              <span className="serif-em">empower and include those in need.</span>&rdquo;
            </blockquote>
            <figcaption className="mt-6 flex items-center gap-3 text-text/70">
              <span className="h-px w-10 bg-accent" aria-hidden />
              <span className="font-semibold text-ink">Nirmala Bhandari</span>
              <span className="text-sm">Founder</span>
            </figcaption>
          </motion.figure>
        </div>

        {/* Image + values */}
        <div className="mt-16 md:mt-24 grid lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.9, ease }}
            className="lg:col-span-5 relative"
          >
            <div className="photo-frame aspect-[4/5] lg:aspect-auto lg:h-full lg:min-h-[520px]">
              <img
                src={imgs.founderCommunity}
                alt="Members of the Nirmala Foundation community together"
                loading="lazy"
                className="ken-burns"
              />
            </div>
            <div className="absolute left-4 right-4 bottom-4 sm:left-6 sm:right-auto sm:bottom-6 sm:max-w-[300px] rounded-2xl bg-white/95 backdrop-blur p-5 soft-shadow-lg">
              <div className="font-display text-4xl text-ink leading-none">1 in 6</div>
              <p className="mt-2 text-sm text-text/70 leading-snug">
                people worldwide live with a disability. Inclusion isn't a niche — it's everyone's
                future.
              </p>
            </div>
          </motion.div>

          <div className="lg:col-span-7 flex flex-col">
            <div className="flex items-baseline justify-between gap-4 pb-6 border-b border-ink/15">
              <h3 className="font-display text-2xl md:text-3xl">Our core values</h3>
              <span className="text-sm text-text/50">What guides us</span>
            </div>
            <ol className="flex-1">
              {values.map((v, i) => (
                <motion.li
                  key={v.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.6, delay: i * 0.08, ease }}
                  className="group grid grid-cols-[3rem_1fr] sm:grid-cols-[4rem_13rem_1fr] gap-x-4 gap-y-1 py-7 border-b border-border"
                >
                  <span className="font-mono-stat text-sm text-accent-ink pt-1.5">0{i + 1}</span>
                  <span className="font-display text-xl md:text-2xl text-ink transition-colors group-hover:text-primary">
                    {v.label}
                  </span>
                  <span className="col-start-2 sm:col-start-3 text-text/70 leading-relaxed">
                    {v.text}
                  </span>
                </motion.li>
              ))}
            </ol>
            <div className="mt-8 rounded-2xl bg-sand p-6 md:p-8">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-text/50">
                Vision
              </div>
              <p className="mt-3 font-display text-xl md:text-2xl text-ink leading-snug">
                {about.vision}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
