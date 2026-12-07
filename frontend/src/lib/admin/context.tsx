import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  http,
  setToken,
  getToken,
  messageOf,
  ApiError,
  UNAUTHORIZED_EVENT,
  type Stamped,
} from "@/lib/api";
import { toast } from "@/components/admin/Toast";
import {
  impactStats as seedImpact,
  testimonials as seedTestimonials,
  programs as seedProgramsData,
  team as seedTeam,
  milestones as seedMilestones,
  newsPosts as seedNews,
  resources as seedResources,
  galleryAlbums as seedAlbums,
  partners as seedPartners,
  donationCampaigns as seedCampaigns,
  socialLinks,
} from "@/lib/constants";
import {
  imgs,
  programImages,
  programGallery,
  teamPhotos,
  newsImages,
  galleryImages,
  partnerImages,
  campaignImages,
} from "@/lib/images";
import nirmalaLogo from "@/assets/nirmala-logo.png";

/* ------------------------------------------------------------------ *
 * Site content + admin session, backed by the REST API.
 *
 * The store is seeded with bundled fallback content so public pages render
 * instantly, then replaced by the server's data. A signed-in admin also
 * receives drafts; public pages read through `useContent()`, which strips
 * anything unpublished, so a draft never leaks onto the live site.
 * ------------------------------------------------------------------ */

const uid = () => {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  } catch {
    /* ignore */
  }
  return `id_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
};

/* ----------------------------- Types ----------------------------- */

export type HeroSlide = Stamped & {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  image: string;
};

export type ImpactStat = Stamped & {
  id: string;
  label: string;
  value: number;
  suffix: string;
};

export type Testimonial = Stamped & {
  id: string;
  quote: string;
  name: string;
  role: string;
};

export type ProgramHighlight = { value: string; label: string };

export type AdminProgram = Stamped & {
  id: string;
  title: string;
  slug: string;
  icon: string; // emoji
  color: string; // hex
  tagline: string;
  desc: string; // short summary
  image: string; // main image (URL or data URL)
  body: string; // rich text HTML
  goals: string[];
  highlights: ProgramHighlight[];
  gallery: string[];
  donateSlug: string;
  published: boolean;
  // SEO
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
};

export type TeamMember = Stamped & {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo: string;
};

export type Milestone = Stamped & { id: string; year: string; title: string; desc: string };

export type Story = Stamped & {
  id: string;
  title: string;
  slug: string;
  category: string;
  date: string;
  excerpt: string;
  readTime: string;
  image: string;
  body: string; // rich text HTML
  published: boolean;
};

export type InvolveWay = Stamped & {
  id: string;
  icon: string;
  title: string;
  text: string;
  cta: string;
};

export type AboutContent = {
  heroTitle: string;
  heroSubtitle: string;
  founderName: string;
  founderRole: string;
  founderImage: string;
  founderStory: string; // rich text HTML
  founderHonours: string[];
  mission: string;
  vision: string;
  values: string;
};

export type ContactInfo = {
  address: string;
  phone: string;
  email: string;
  whatsapp: string;
  hours: string;
  mapEmbed: string;
  facebook: string;
  instagram: string;
  youtube: string;
  linkedin: string;
};

export type SiteSettings = {
  siteName: string;
  tagline: string;
  description: string;
  logo: string;
  primaryColor: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
};

export type FooterLink = { id: string; label: string; url: string };

export type FooterContent = {
  aboutText: string;
  newsletterHeading: string;
  newsletterText: string;
  copyright: string;
  legalLinks: FooterLink[];
};

export type Resource = Stamped & {
  id: string;
  title: string;
  category: string;
  year: string;
  desc: string;
  url: string;
};

export type GalleryAlbum = Stamped & {
  id: string;
  title: string;
  slug: string;
  color: string;
  cover: string;
  images: string[];
};

export type PartnerItem = Stamped & {
  id: string;
  name: string;
  tagline: string;
  desc: string;
  region: string;
  type: string;
  since: string;
  areas: string[];
  url: string;
  color: string;
  logo: string;
  featured: boolean;
};

export type CampaignTier = { amount: number; impact: string };
export type CampaignStory = { name: string; role: string; quote: string };

/**
 * A fundraising campaign, as returned by the backend.
 *
 * `raised` / `donors` / `percent` are server-computed virtuals — they sum the
 * admin-editable historic offsets with the live total of completed donations.
 * Never write to them; edit `goal`, `raisedOffset` and `donorsOffset` instead.
 */
export type Campaign = Stamped & {
  id: string;
  title: string;
  slug: string;
  icon: string;
  color: string;
  image: string;
  goal: number;
  raisedOffset: number;
  donorsOffset: number;
  /** Derived, read-only. */
  raisedOnline: number;
  donorsOnline: number;
  donationCount: number;
  lastDonationAt: string | null;
  raised: number;
  donors: number;
  percent: number;
  remaining: number;
  acceptsDonations: boolean;
  urgent: boolean;
  featured: boolean;
  desc: string;
  longDesc: string;
  why: string;
  tiers: CampaignTier[];
  stories: CampaignStory[];
  programSlug: string;
  currency: string;
  active: boolean;
  published: boolean;
  endsAt: string | null;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  /** Display order on the donate page — set via the reorder endpoint. */
  order: number;
};

/** Fields an admin may edit — the derived totals are excluded by construction. */
export type CampaignInput = Omit<
  Campaign,
  | "id"
  | "raisedOnline"
  | "donorsOnline"
  | "donationCount"
  | "lastDonationAt"
  | "raised"
  | "donors"
  | "percent"
  | "remaining"
  | "acceptsDonations"
  | "order"
  | "createdAt"
  | "updatedAt"
>;

/** Homepage sections an admin can show or hide. Order = render order. */
export const HOME_SECTIONS = [
  { key: "hero", label: "Hero carousel", hint: "The big rotating banner at the top." },
  { key: "mission", label: "Mission & vision", hint: "Mission, vision and values cards." },
  { key: "programs", label: "Programs", hint: "Grid of published programs." },
  { key: "impact", label: "Impact counters", hint: "Animated numbers (people reached, etc.)." },
  { key: "rights", label: "Rights band", hint: "The disability-rights statement band." },
  { key: "founder", label: "Founder spotlight", hint: "Founder photo and story teaser." },
  { key: "testimonials", label: "Testimonials", hint: "Rotating quotes." },
  { key: "news", label: "Latest news", hint: "The three newest published stories." },
  {
    key: "newsletter",
    label: "Get involved & newsletter",
    hint: "Ways to help and the sign-up form.",
  },
  { key: "partners", label: "Partners strip", hint: "Scrolling partner logos." },
  { key: "donate", label: "Donate call-to-action", hint: "The closing donation banner." },
] as const;

export type HomeSectionKey = (typeof HOME_SECTIONS)[number]["key"];

export type HomeLayout = {
  /** Sections switched off by an admin. Empty = everything shows. */
  hidden: HomeSectionKey[];
};

export type HomeContent = {
  homeLayout: HomeLayout;
  heroSlides: HeroSlide[];
  impactStats: ImpactStat[];
  testimonials: Testimonial[];
  programs: AdminProgram[];
  about: AboutContent;
  team: TeamMember[];
  milestones: Milestone[];
  stories: Story[];
  getInvolved: InvolveWay[];
  contactInfo: ContactInfo;
  settings: SiteSettings;
  footer: FooterContent;
  resources: Resource[];
  galleryAlbums: GalleryAlbum[];
  partners: PartnerItem[];
  campaigns: Campaign[];
};

/** Keys of HomeContent whose value is an orderable array of `{ id }` items. */
export type ArrayContentKey =
  | "heroSlides"
  | "impactStats"
  | "testimonials"
  | "programs"
  | "team"
  | "milestones"
  | "stories"
  | "getInvolved"
  | "resources"
  | "galleryAlbums"
  | "partners"
  | "campaigns";

/* --------------------------- Seed data --------------------------- */

function defaultContent(): HomeContent {
  return {
    homeLayout: { hidden: [] },
    heroSlides: [
      {
        id: uid(),
        eyebrow: "Nirmala Foundation · Nepal",
        title: "Let no one sit on the sideline.",
        text: "Fostering a diverse and inclusive society with equal opportunities for all.",
        image: imgs.heroSideline,
      },
      {
        id: uid(),
        eyebrow: "Adaptive Sports",
        title: "Every person deserves a place to play.",
        text: "From wheelchair basketball to para-badminton, sport is how many Nepalis with disabilities step into public life for the first time.",
        image: imgs.heroAthlete,
      },
      {
        id: uid(),
        eyebrow: "Inclusion is a right",
        title: "Diversity, Equity & Inclusion.",
        text: "Globally, 1 in 6 people live with a disability. We build the pathways — mobility, education and health — that turn ability into opportunity.",
        image: imgs.heroAmputeeFootball,
      },
    ],
    impactStats: seedImpact.map((s) => ({ id: uid(), ...s })),
    testimonials: seedTestimonials.map((t) => ({ id: uid(), ...t })),
    programs: seedProgramsData.map((p) => ({
      id: uid(),
      title: p.title,
      slug: p.slug,
      icon: p.icon,
      color: p.color,
      tagline: p.tagline,
      desc: p.desc,
      image: programImages[p.slug] ?? "",
      body: p.philosophy.map((para) => `<p>${para}</p>`).join(""),
      goals: [...p.goals],
      highlights: p.highlights.map((h) => ({ value: String(h.value), label: h.label })),
      gallery: programGallery[p.slug] ?? [],
      donateSlug: p.donateSlug,
      published: true,
      seoTitle: `${p.title} | Nirmala Foundation Nepal`,
      seoDescription: p.desc,
      seoKeywords: `${p.title}, disability inclusion Nepal, ${p.slug.replace(/-/g, " ")}`,
    })),
    about: {
      heroTitle: "Building belonging across Nepal.",
      heroSubtitle:
        "A Kathmandu-based foundation working on disability inclusion through sports, arts, education and mobility — founded and led by people with lived experience.",
      founderName: "Nirmala Bhandari",
      founderRole: "Founder & Executive Director",
      founderImage: imgs.founderAbout,
      founderStory:
        "<p>The Nirmala Foundation Nepal was founded in January 2024 by <strong>Nirmala Bhandari</strong> — a woman with a disability whose own life is the reason this organisation exists. From her early years as a resident of the Hope Centre, she refused to let circumstance decide what she could become.</p><p>Today she is a national wheelchair basketball player and para-powerlifter, a <strong>Miss Disability Queen</strong>, a UN Women Nepal honoree, and was named to the <strong>D-30 Disability Impact List 2025</strong>.</p>",
      founderHonours: [
        "National wheelchair basketball player",
        "Para-powerlifter",
        "Miss Disability Queen",
        "UN Women Nepal honoree",
        "D-30 Disability Impact List 2025",
      ],
      mission: "Foster a diverse and inclusive society with equal opportunities for all.",
      vision: "Celebrate Diversity, Equity and Inclusion with universal wellbeing and mobility.",
      values: "Dignity, accessibility, joy, community, and unwavering advocacy.",
    },
    team: seedTeam.map((t, i) => ({ id: uid(), ...t, photo: teamPhotos[i % teamPhotos.length] })),
    milestones: seedMilestones.map((m) => ({ id: uid(), ...m })),
    stories: seedNews.map((n) => ({
      id: uid(),
      title: n.title,
      slug: n.slug,
      category: n.category,
      date: n.date,
      excerpt: n.excerpt,
      readTime: n.readTime,
      image: newsImages[n.slug] ?? "",
      body: `<p>${n.excerpt}</p>`,
      published: true,
    })),
    getInvolved: [
      {
        id: uid(),
        icon: "🙌",
        title: "Volunteer",
        text: "Give your time at camps, tournaments, and tutoring circles across the Kathmandu Valley.",
        cta: "Become a volunteer",
      },
      {
        id: uid(),
        icon: "🤝",
        title: "Partner with us",
        text: "Organisations and schools can co-design inclusive programmes and share resources.",
        cta: "Start a partnership",
      },
      {
        id: uid(),
        icon: "💛",
        title: "Donate",
        text: "Fund wheelchairs, equipment, school supplies, and rural health camps.",
        cta: "Make a donation",
      },
      {
        id: uid(),
        icon: "📣",
        title: "Fundraise",
        text: "Run a campaign among friends, family, or colleagues to support our work.",
        cta: "Start fundraising",
      },
    ],
    contactInfo: {
      address: "Kathmandu, Nepal",
      phone: "+977 986-8948425",
      email: "info@nirmalafoundation.org.np",
      whatsapp: "9779868948425",
      hours: "Sun–Fri, 10:00 AM – 5:00 PM",
      mapEmbed:
        "https://www.openstreetmap.org/export/embed.html?bbox=85.30%2C27.69%2C85.34%2C27.72&layer=mapnik",
      facebook: socialLinks.facebook,
      instagram: socialLinks.instagram,
      youtube: socialLinks.youtube,
      linkedin: socialLinks.linkedin,
    },
    settings: {
      siteName: "Nirmala Foundation Nepal",
      tagline: "Breaking Barriers, Building Belonging",
      description:
        "Empowering people with disabilities through sports, arts, education & mobility in Nepal.",
      logo: nirmalaLogo,
      primaryColor: "#5B2C86",
      seoTitle: "Nirmala Foundation Nepal | Breaking Barriers, Building Belonging",
      seoDescription:
        "Empowering people with disabilities through sports, arts, education & mobility in Nepal.",
      seoKeywords: "disability inclusion Nepal, adaptive sports, Nirmala Foundation, Kathmandu NGO",
    },
    footer: {
      aboutText:
        "Empowering communities, breaking barriers, and inspiring futures for people with disabilities across Nepal.",
      newsletterHeading: "Add hope to your inbox",
      newsletterText:
        "Monthly stories from the field, program updates, and simple ways to get involved — straight to you.",
      copyright: "© 2025 Nirmala Foundation Nepal. Registered NGO, Nepal.",
      legalLinks: [
        { id: uid(), label: "Privacy Policy", url: "#" },
        { id: uid(), label: "Terms", url: "#" },
      ],
    },
    resources: seedResources.map((r) => ({ id: uid(), ...r, url: "#" })),
    galleryAlbums: seedAlbums.map((a) => ({
      id: uid(),
      title: a.title,
      slug: a.slug,
      color: a.color,
      cover: galleryImages[a.slug] ?? "",
      images: [],
    })),
    campaigns: seedCampaigns.map((c, i) => ({
      id: uid(),
      title: c.title,
      slug: c.slug,
      icon: c.icon,
      color: c.color,
      image: campaignImages[c.slug] ?? "",
      goal: c.goal,
      raisedOffset: c.raised,
      donorsOffset: c.donors,
      raisedOnline: 0,
      donorsOnline: 0,
      donationCount: 0,
      lastDonationAt: null,
      order: i,
      raised: c.raised,
      donors: c.donors,
      percent: Math.min(100, Math.round((c.raised / c.goal) * 100)),
      remaining: Math.max(0, c.goal - c.raised),
      acceptsDonations: true,
      urgent: !!c.urgent,
      featured: i === 0,
      desc: c.desc,
      longDesc: c.longDesc,
      why: c.why,
      tiers: c.tiers.map((t) => ({ amount: t.amount, impact: t.impact })),
      stories: c.stories.map((st) => ({ name: st.name, role: st.role, quote: st.quote })),
      programSlug: "",
      currency: "NPR",
      active: true,
      published: true,
      endsAt: null,
      seoTitle: `${c.title} | Donate | Nirmala Foundation Nepal`,
      seoDescription: c.desc,
      seoKeywords: `${c.title}, donate Nepal, disability inclusion`,
    })),
    partners: seedPartners.map((p) => ({
      id: uid(),
      name: p.name,
      tagline: p.tagline,
      desc: p.desc,
      region: p.region,
      type: p.type,
      since: p.since,
      areas: [...p.areas],
      url: p.url,
      color: p.color,
      logo: partnerImages[p.name] ?? "",
      featured: !!p.featured,
    })),
  };
}

/* --------------------------- Auth ctx ---------------------------- */

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "editor";
};

type AuthCtx = {
  user: AuthUser | null;
  isAuthed: boolean;
  ready: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  /** Replace the cached user after a profile edit. */
  setUser: (u: AuthUser) => void;
};

/** The one thing every collection item is guaranteed to have. */
type Identified = { id: string };

/** Frontend content-collection key → backend REST resource path. */
const ENDPOINTS: Record<ArrayContentKey, string> = {
  heroSlides: "hero-slides",
  impactStats: "impact-stats",
  testimonials: "testimonials",
  programs: "programs",
  team: "team",
  milestones: "milestones",
  stories: "stories",
  getInvolved: "involve-ways",
  resources: "resources",
  galleryAlbums: "gallery-albums",
  partners: "partners",
  campaigns: "campaigns",
};

/** Human names for toasts ("Story saved", "Could not delete partner"). */
const NOUN: Record<ArrayContentKey, string> = {
  heroSlides: "Hero slide",
  impactStats: "Impact counter",
  testimonials: "Testimonial",
  programs: "Program",
  team: "Team member",
  milestones: "Milestone",
  stories: "Story",
  getInvolved: "Get-involved option",
  resources: "Resource",
  galleryAlbums: "Album",
  partners: "Partner",
  campaigns: "Campaign",
};

/** Singleton sections and the settings key each is stored under. */
export type SectionKey = "about" | "contactInfo" | "settings" | "footer" | "homeLayout";
const SECTION_KEYS: Record<SectionKey, string> = {
  about: "about",
  contactInfo: "contact",
  settings: "site",
  footer: "footer",
  homeLayout: "home",
};
const SECTION_NOUN: Record<SectionKey, string> = {
  about: "About page",
  contactInfo: "Contact details",
  settings: "Site settings",
  footer: "Footer",
  homeLayout: "Homepage layout",
};

const AuthContext = createContext<AuthCtx | null>(null);

/* -------------------------- Content ctx -------------------------- */

/** Every mutator resolves `true` on success and `false` after showing the error. */
type Add<T> = (item: Omit<T, "id">) => Promise<boolean>;
type Update<T> = (id: string, item: Partial<Omit<T, "id">>) => Promise<boolean>;
type Remove = (id: string) => Promise<boolean>;

type ContentCtx = {
  content: HomeContent;
  /** True until the first server fetch finishes. */
  loading: boolean;
  /** The server couldn't be reached on the last load: what's shown is not live data. */
  loadError: boolean;
  addHeroSlide: Add<HeroSlide>;
  updateHeroSlide: Update<HeroSlide>;
  removeHeroSlide: Remove;
  addImpactStat: Add<ImpactStat>;
  updateImpactStat: Update<ImpactStat>;
  removeImpactStat: Remove;
  addTestimonial: Add<Testimonial>;
  updateTestimonial: Update<Testimonial>;
  removeTestimonial: Remove;
  addProgram: Add<AdminProgram>;
  updateProgram: Update<AdminProgram>;
  removeProgram: Remove;
  addTeam: Add<TeamMember>;
  updateTeam: Update<TeamMember>;
  removeTeam: Remove;
  addMilestone: Add<Milestone>;
  updateMilestone: Update<Milestone>;
  removeMilestone: Remove;
  addStory: Add<Story>;
  updateStory: Update<Story>;
  removeStory: Remove;
  addInvolve: Add<InvolveWay>;
  updateInvolve: Update<InvolveWay>;
  removeInvolve: Remove;
  addResource: Add<Resource>;
  updateResource: Update<Resource>;
  removeResource: Remove;
  addAlbum: Add<GalleryAlbum>;
  updateAlbum: Update<GalleryAlbum>;
  removeAlbum: Remove;
  addPartner: Add<PartnerItem>;
  updatePartner: Update<PartnerItem>;
  removePartner: Remove;
  addCampaign: (c: CampaignInput) => Promise<boolean>;
  updateCampaign: (id: string, c: Partial<CampaignInput>) => Promise<boolean>;
  removeCampaign: Remove;
  /** Re-pull campaign totals after donations settle. */
  refreshCampaigns: () => Promise<void>;
  /** Save a whole singleton section (About, Contact, Site, Footer, Homepage layout). */
  saveSection: <K extends SectionKey>(key: K, data: HomeContent[K]) => Promise<boolean>;
  /** Flip `published` on any collection that has it. */
  setPublished: (
    key: "programs" | "stories" | "campaigns",
    id: string,
    published: boolean,
  ) => Promise<boolean>;
  /** Move an item up/down; persisted via the reorder endpoint. */
  move: (collection: ArrayContentKey, id: string, dir: -1 | 1) => void;
  /** Reload everything from the server. */
  refresh: () => Promise<boolean>;
};

const ContentContext = createContext<ContentCtx | null>(null);

/* ------------------------- Provider ------------------------------ */

export function AdminProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // Seeded with local defaults so the public UI renders instantly, then the
  // real content from the backend replaces it once fetched.
  const [content, setContent] = useState<HomeContent>(() => defaultContent());

  const contentRef = useRef(content);
  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  /**
   * Fetch every collection + singleton. Sent with the admin's token when
   * there is one, so drafts come back too (public pages filter them out).
   */
  const fetchAll = useCallback(async () => {
    const q = "?limit=500&sort=order";
    const opt = { auth: !!getToken() } as const;
    const [
      settings,
      hero,
      impact,
      testi,
      progs,
      team,
      miles,
      stories,
      involve,
      resc,
      albums,
      prtnrs,
      camps,
    ] = await Promise.all([
      http.get<Record<string, unknown>>("/settings", opt).catch(() => null),
      http.get<HeroSlide[]>(`/hero-slides${q}`, opt).catch(() => null),
      http.get<ImpactStat[]>(`/impact-stats${q}`, opt).catch(() => null),
      http.get<Testimonial[]>(`/testimonials${q}`, opt).catch(() => null),
      http.get<AdminProgram[]>(`/programs${q}`, opt).catch(() => null),
      http.get<TeamMember[]>(`/team${q}`, opt).catch(() => null),
      http.get<Milestone[]>(`/milestones${q}`, opt).catch(() => null),
      http.get<Story[]>(`/stories${q}`, opt).catch(() => null),
      http.get<InvolveWay[]>(`/involve-ways${q}`, opt).catch(() => null),
      http.get<Resource[]>(`/resources${q}`, opt).catch(() => null),
      http.get<GalleryAlbum[]>(`/gallery-albums${q}`, opt).catch(() => null),
      http.get<PartnerItem[]>(`/partners${q}`, opt).catch(() => null),
      http.get<Campaign[]>("/campaigns?all=true&limit=200&sort=order", opt).catch(() => null),
    ]);
    const reached = [settings, hero, progs, stories, camps].some((x) => x !== null);
    setLoadError(!reached);
    if (!reached) return false;
    setContent((c) => {
      const s = (settings ?? {}) as Record<string, Record<string, unknown> | undefined>;
      return {
        ...c,
        heroSlides: hero ?? c.heroSlides,
        impactStats: impact ?? c.impactStats,
        testimonials: testi ?? c.testimonials,
        programs: progs ?? c.programs,
        team: team ?? c.team,
        milestones: miles ?? c.milestones,
        stories: stories ?? c.stories,
        getInvolved: involve ?? c.getInvolved,
        resources: resc ?? c.resources,
        galleryAlbums: albums ?? c.galleryAlbums,
        partners: prtnrs ?? c.partners,
        campaigns: camps ?? c.campaigns,
        settings: s.site ? { ...c.settings, ...s.site } : c.settings,
        about: s.about ? { ...c.about, ...s.about } : c.about,
        contactInfo: s.contact ? { ...c.contactInfo, ...s.contact } : c.contactInfo,
        footer: s.footer ? { ...c.footer, ...s.footer } : c.footer,
        homeLayout: s.home ? { ...c.homeLayout, ...s.home } : c.homeLayout,
      };
    });
    return true;
  }, []);

  // On mount: restore session (if a token exists) then load content.
  useEffect(() => {
    (async () => {
      if (getToken()) {
        try {
          const u = await http.get<AuthUser>("/auth/me");
          setUser(u);
        } catch (e) {
          // Only a rejected token signs you out; a network blip keeps it
          // so a refresh once the server is back restores the session.
          if (e instanceof ApiError && e.status === 401) setToken(null);
        }
      }
      await fetchAll().catch(() => setLoadError(true));
      setReady(true);
      setLoading(false);
    })();
  }, [fetchAll]);

  // An authenticated call came back 401 — the session expired or the
  // account was disabled. Drop the user; AdminShell redirects to sign-in.
  useEffect(() => {
    const onExpired = () => {
      setUser((u) => {
        if (u) toast.error("Your session has expired. Please sign in again.");
        return null;
      });
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onExpired);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onExpired);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await http.post<{ token: string; user: AuthUser }>(
          "/auth/login",
          { email: email.trim(), password },
          { auth: false },
        );
        setToken(res.token);
        setUser(res.user);
        // Reload with the token so drafts appear in the admin lists.
        fetchAll().catch(() => {});
        return { ok: true };
      } catch (e) {
        return { ok: false, error: messageOf(e, "Sign in failed") };
      }
    },
    [fetchAll],
  );

  const logout = useCallback(() => {
    http.post("/auth/logout").catch(() => {});
    setToken(null);
    setUser(null);
  }, []);

  const authValue = useMemo<AuthCtx>(
    () => ({ user, isAuthed: !!user, ready, login, logout, setUser }),
    [user, ready, login, logout],
  );

  // API-backed collection mutators. Each hits the backend, reconciles local
  // state with the server's response, and tells the user what happened.
  const contentValue = useMemo<ContentCtx>(() => {
    const addTo = async (key: ArrayContentKey, item: unknown) => {
      try {
        const list = contentRef.current[key] as (Identified & { order?: number })[];
        // News is newest-first: a new story goes to the top so it shows in
        // "Latest stories" straight away. Everything else is appended.
        const first = key === "stories";
        const order = first
          ? Math.min(0, ...list.map((it) => it.order ?? 0)) - 1
          : Math.max(list.length - 1, ...list.map((it) => it.order ?? 0)) + 1;
        const body = { ...(item as object), order };
        const doc = await http.post<Identified>(`/${ENDPOINTS[key]}`, body);
        setContent((c) => ({
          ...c,
          [key]: first ? [doc, ...(c[key] as Identified[])] : [...(c[key] as Identified[]), doc],
        }));
        toast.success(`${NOUN[key]} added`);
        return true;
      } catch (e) {
        toast.error(`Could not add ${NOUN[key].toLowerCase()}: ${messageOf(e)}`);
        return false;
      }
    };
    const updateIn = async (key: ArrayContentKey, id: string, patch: unknown, quiet = false) => {
      try {
        // Never send server-owned fields back.
        const { id: _id, createdAt: _c, updatedAt: _u, ...body } = patch as Record<string, unknown>;
        const doc = await http.patch<Identified>(`/${ENDPOINTS[key]}/${id}`, body);
        setContent((c) => ({
          ...c,
          [key]: (c[key] as Identified[]).map((it) => (it.id === id ? doc : it)),
        }));
        if (!quiet) toast.success(`${NOUN[key]} saved`);
        return true;
      } catch (e) {
        toast.error(`Could not save ${NOUN[key].toLowerCase()}: ${messageOf(e)}`);
        return false;
      }
    };
    const removeFrom = async (key: ArrayContentKey, id: string) => {
      try {
        await http.delete(`/${ENDPOINTS[key]}/${id}`);
        setContent((c) => ({
          ...c,
          [key]: (c[key] as Identified[]).filter((it) => it.id !== id),
        }));
        toast.success(`${NOUN[key]} deleted`);
        return true;
      } catch (e) {
        toast.error(`Could not delete ${NOUN[key].toLowerCase()}: ${messageOf(e)}`);
        return false;
      }
    };

    return {
      content,
      loading,
      loadError,
      addHeroSlide: (s) => addTo("heroSlides", s),
      updateHeroSlide: (id, s) => updateIn("heroSlides", id, s),
      removeHeroSlide: (id) => removeFrom("heroSlides", id),
      addImpactStat: (s) => addTo("impactStats", s),
      updateImpactStat: (id, s) => updateIn("impactStats", id, s),
      removeImpactStat: (id) => removeFrom("impactStats", id),
      addTestimonial: (t) => addTo("testimonials", t),
      updateTestimonial: (id, t) => updateIn("testimonials", id, t),
      removeTestimonial: (id) => removeFrom("testimonials", id),
      addProgram: (p) => addTo("programs", p),
      updateProgram: (id, p) => updateIn("programs", id, p),
      removeProgram: (id) => removeFrom("programs", id),
      addTeam: (t) => addTo("team", t),
      updateTeam: (id, t) => updateIn("team", id, t),
      removeTeam: (id) => removeFrom("team", id),
      addMilestone: (m) => addTo("milestones", m),
      updateMilestone: (id, m) => updateIn("milestones", id, m),
      removeMilestone: (id) => removeFrom("milestones", id),
      addStory: (s) => addTo("stories", s),
      updateStory: (id, s) => updateIn("stories", id, s),
      removeStory: (id) => removeFrom("stories", id),
      addInvolve: (w) => addTo("getInvolved", w),
      updateInvolve: (id, w) => updateIn("getInvolved", id, w),
      removeInvolve: (id) => removeFrom("getInvolved", id),
      addResource: (r) => addTo("resources", r),
      updateResource: (id, r) => updateIn("resources", id, r),
      removeResource: (id) => removeFrom("resources", id),
      addAlbum: (a) => addTo("galleryAlbums", a),
      updateAlbum: (id, a) => updateIn("galleryAlbums", id, a),
      removeAlbum: (id) => removeFrom("galleryAlbums", id),
      addPartner: (p) => addTo("partners", p),
      updatePartner: (id, p) => updateIn("partners", id, p),
      removePartner: (id) => removeFrom("partners", id),
      addCampaign: (c) => addTo("campaigns", c),
      updateCampaign: (id, c) => updateIn("campaigns", id, c),
      removeCampaign: (id) => removeFrom("campaigns", id),
      refreshCampaigns: async () => {
        try {
          const list = await http.get<Campaign[]>("/campaigns?all=true&limit=200&sort=order");
          setContent((c) => ({ ...c, campaigns: list }));
        } catch (e) {
          toast.error(`Could not refresh campaigns: ${messageOf(e)}`);
        }
      },
      saveSection: async (key, data) => {
        try {
          const saved = await http.put<HomeContent[typeof key]>(
            `/settings/${SECTION_KEYS[key]}`,
            data,
          );
          setContent((c) => ({ ...c, [key]: { ...c[key], ...(saved as object) } }));
          toast.success(`${SECTION_NOUN[key]} saved — the live site is updated`);
          return true;
        } catch (e) {
          toast.error(`Could not save ${SECTION_NOUN[key].toLowerCase()}: ${messageOf(e)}`);
          return false;
        }
      },
      setPublished: async (key, id, published) => {
        const ok = await updateIn(key, id, { published }, true);
        if (ok) {
          toast.success(
            published
              ? `${NOUN[key]} published — visible on the live site`
              : `${NOUN[key]} hidden — moved to drafts`,
          );
        }
        return ok;
      },
      move: (collection, id, dir) => {
        const before = contentRef.current[collection] as Identified[];
        const arr = [...before];
        const i = arr.findIndex((it) => it.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= arr.length) return;
        [arr[i], arr[j]] = [arr[j], arr[i]];
        setContent((c) => ({ ...c, [collection]: arr }));
        http
          .patch(`/${ENDPOINTS[collection]}/reorder`, {
            items: arr.map((it, idx) => ({ id: it.id, order: idx })),
          })
          .catch((e) => {
            // Put it back so the screen matches what is really saved.
            setContent((c) => ({ ...c, [collection]: before }));
            toast.error(`Could not change the order: ${messageOf(e)}`);
          });
      },
      refresh: () => fetchAll(),
    };
  }, [content, loading, loadError, fetchAll]);

  return (
    <AuthContext.Provider value={authValue}>
      <ContentContext.Provider value={contentValue}>{children}</ContentContext.Provider>
    </AuthContext.Provider>
  );
}

/**
 * Read-only hook for PUBLIC pages: the same content with every unpublished
 * program, story and campaign removed. An admin browsing the live site in
 * another tab therefore sees exactly what visitors see.
 */
export function useContent(): HomeContent {
  const { content } = useHomeContent();
  return useMemo(
    () => ({
      ...content,
      programs: content.programs.filter((p) => p.published !== false),
      stories: content.stories.filter((s) => s.published !== false),
      campaigns: content.campaigns.filter((c) => c.published !== false),
    }),
    [content],
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AdminProvider");
  return ctx;
}

/** Full content (drafts included) plus mutators — for the admin panel. */
export function useHomeContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error("useHomeContent must be used within AdminProvider");
  return ctx;
}
