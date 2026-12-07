import type { ComponentType } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { HeroSection } from "@/components/home/HeroSection";
import { MissionVision } from "@/components/home/MissionVision";
import { RightsBand } from "@/components/home/RightsBand";
import { FounderSpotlight } from "@/components/home/FounderSpotlight";
import { ImpactCounters } from "@/components/home/ImpactCounters";
import { ProgramsGrid } from "@/components/home/ProgramsGrid";
import { TestimonialsCarousel } from "@/components/home/TestimonialsCarousel";
import { NewsPreview } from "@/components/home/NewsPreview";
import { DonateCtaSection } from "@/components/home/DonateCtaSection";
import { PartnersMarquee } from "@/components/home/PartnersMarquee";
import { NewsletterStrip } from "@/components/home/NewsletterStrip";
import { HOME_SECTIONS, useContent, type HomeSectionKey } from "@/lib/admin/context";
import { usePageMeta } from "@/lib/meta";

export const Route = createFileRoute("/")({ component: Index });

const SECTION_COMPONENTS: Record<HomeSectionKey, ComponentType> = {
  hero: HeroSection,
  mission: MissionVision,
  programs: ProgramsGrid,
  impact: ImpactCounters,
  rights: RightsBand,
  founder: FounderSpotlight,
  testimonials: TestimonialsCarousel,
  news: NewsPreview,
  newsletter: NewsletterStrip,
  partners: PartnersMarquee,
  donate: DonateCtaSection,
};

function Index() {
  // Admins switch sections on/off from Admin → Home Page → Page sections.
  const { homeLayout, settings } = useContent();
  // Admin → Settings → Search & sharing.
  usePageMeta(settings.seoTitle, settings.seoDescription);
  const hidden = new Set(homeLayout.hidden ?? []);

  return (
    <>
      {HOME_SECTIONS.filter((s) => !hidden.has(s.key)).map((s) => {
        const Section = SECTION_COMPONENTS[s.key];
        return (
          // `display: contents` keeps the wrapper out of the layout entirely.
          <div key={s.key} data-home-section={s.key} style={{ display: "contents" }}>
            <Section />
          </div>
        );
      })}
    </>
  );
}
