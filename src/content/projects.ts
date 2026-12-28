import { pending, type Pending, type Photo } from "./types";

export const PROJECT_IDS = [
  "field-shift",
  "grow365",
  "clinical-nlp",
  "language-id",
  "mortgage-defaults",
  "pickl-hq",
  "mil-survey",
] as const;
export type ProjectId = (typeof PROJECT_IDS)[number];

export type LinkSlot = string | Pending | { unavailable: string };

/**
 * Where a project can be opened, in the order the buttons appear. A URL makes
 * a working button; `{ unavailable }` shows it disabled with that reason;
 * pending shows it disabled and flags a TODO in development. Leave a key out
 * and that button isn't shown.
 */
export const LINK_KEYS = ["live", "appStore", "googlePlay", "github"] as const;
export type LinkKey = (typeof LINK_KEYS)[number];
export const LINK_LABELS: Record<LinkKey, string> = {
  live: "Live site",
  appStore: "App Store",
  googlePlay: "Google Play",
  github: "GitHub",
};

/** Drawn figures that explain the problem, for projects without a screenshot of their own. */
export type Figure = "fields" | "bags";

export type Project = {
  id: ProjectId;
  /** Ring-segment number on the gearbox, 00–06. */
  index: string;
  /** What kind of work it is, in plain words. */
  category: string;
  title: string;
  description: (string | Pending)[];
  team?: string;
  tech: string[];
  /** The measured result. The survey has none. */
  result?: string;
  links: Partial<Record<LinkKey, LinkSlot>>;
  /** A short line under the buttons (card and knowledge file). */
  linkNote?: string;
  /** The main picture, uncropped, with its pixel size. */
  image?: Photo & { width: number; height: number };
  /** A second, smaller picture. */
  photo?: Photo & { width: number; height: number };
  /** The app's own icon, shown beside the title. A path under /public. */
  icon?: string;
  /** Phone screenshots, shown in device frames. */
  screens?: Photo[];
  figure?: Figure;
};

export const projects: Project[] = [
  {
    id: "field-shift",
    index: "00",
    category: "NASA Space Apps, Earth observation",
    title: "Field Shift: Adapting Farms with NASA Data",
    description: [
      "Built in two days with three teammates at NASA's International Space Apps Challenge on the Gold Coast. Field Shift helps farmers explore crop rotations and choose when to sow, using 30 years of NASA Earth observation data: MODIS land surface temperature from the Terra and Aqua satellites, ECOSTRESS, and NASA POWER climate records.",
      "We fitted harmonic regression models to land surface temperature and rainfall, and got the tool working for wheat, barley and corn across Perth, Brisbane and Melbourne. The same data covers almost anywhere on Earth, so soil moisture, soil nutrients, erosion and extreme weather are next.",
      pending(
        'One sentence on the part you owned, e.g. "I built the land surface temperature model…"',
      ),
    ],
    // TODO(nadun): confirm the spelling, Nicholls or Nichols.
    team: "Team: Patrick Bujok (mentor), Jean-Luc Gravelle, Cole Nicholls",
    // TODO(nadun): confirm the front-end stack.
    tech: ["Python", "harmonic regression", "MODIS (Terra/Aqua)", "ECOSTRESS", "NASA POWER", "Netlify"],
    result: "30 yrs of NASA data → sowing windows · 3 crops × 3 cities",
    image: {
      src: "/images/projects/field-shift-app.jpg",
      alt: "Screenshot of the Field Shift prototype: predicted land surface temperature and typical rainfall across a year, above the sowing, crop growth, harvesting and post-harvest windows.",
      width: 1701,
      height: 857,
    },
    photo: {
      src: "/images/projects/field-shift.jpg",
      alt: "Group photo of participants at NASA's International Space Apps Challenge",
      width: 1152,
      height: 829,
    },
    links: {
      // TODO(nadun): confirm the prototype URL; one earlier note had nasafieldship.netlify.app.
      live: "https://nasafieldshift.netlify.app",
      github: "https://github.com/nadunchandrabahu/field-shift-nasa",
    },
  },
  {
    id: "grow365",
    index: "01",
    category: "Mobile app, full-stack",
    title: "Grow365",
    icon: "/images/projects/grow365-icon.webp",
    description: [
      "A Bible study app with a study for every day of the year, a private journal, reading streaks and study groups with live discussions. I built it as sole developer for a ministry, which writes the studies.",
      "The app is React Native and TypeScript, on a PostgreSQL backend (Supabase) with row-level security on every table, serverless functions, push notifications and in-app subscriptions. An automated pipeline takes each study from a Google Form into the app. More than 4,800 automated tests cover the app, database and server code, and I took it from first build through store review to release on iPhone and Android.",
      "I also designed and built the website. It reads prices from the App Store and Google Play every day and shows visitors the price in their own country, and people can delete their account there without the app, through the same Supabase backend.",
    ],
    tech: ["React Native", "Expo", "TypeScript", "PostgreSQL", "Supabase", "Deno", "RevenueCat", "Jest", "Maestro", "EAS"],
    result: "Live on the App Store and Google Play · 4,800+ automated tests",
    screens: [
      {
        src: "/images/projects/grow365-home.webp",
        alt: "Grow365 home screen: a greeting above today's Bible study card, with tabs for home, journal, groups and profile",
      },
      {
        src: "/images/projects/grow365-streak.webp",
        alt: "Grow365 streak screen: three days in a row, with progress to the next milestone",
      },
    ],
    links: {
      live: "https://grow365.net",
      appStore: "https://apps.apple.com/us/app/grow365/id6849816785",
      googlePlay: "https://play.google.com/store/apps/details?id=net.grow365.app",
      // Documentation only. The source repo stays private.
      github: "https://github.com/nadunchandrabahu/Grow365-Public",
    },
    linkNote: "The GitHub repo is a write-up of the project. The source code is private, but I'm happy to give access to potential employers and code reviewers.",
  },
  {
    id: "clinical-nlp",
    index: "02",
    category: "Research in natural language processing",
    title: "Empowering Medical Data Analytics with AI",
    description: [
      "A team research project, and my master's major project (graded 82, Distinction), on getting language models to disambiguate clinical abbreviations. I owned Task 1: framing it, collecting and cleaning the CASI dataset of around 26,500 clinical notes, and building the BERT and BioBERT baseline the rest of the team measured against. The final comparison showed GPT-4.1 nano clearly outperformed the encoder baselines, with a fuzzy-match step to credit answers that were right but worded differently.",
    ],
    tech: ["Python", "Hugging Face Transformers", "BERT", "BioBERT", "GPT-4.1", "Google Colab"],
    result: "baseline established → GPT-4.1 nano ~48.7% accuracy",
    image: {
      src: "/images/projects/clinical-nlp.jpg",
      alt: "Illustration of clinicians around a glowing display of linked medical notes",
      width: 720,
      height: 720,
    },
    links: { github: "https://github.com/nadunchandrabahu/Empowering-medical-data-analytics-with-AI" },
  },
  {
    id: "language-id",
    index: "03",
    category: "Machine learning for speech",
    title: "Language ID for Endangered Languages (Hack 2025)",
    description: [
      "Built at a hackathon for Global Recordings Network, who catalogue audio in thousands of rare and endangered languages. I handled the model side: fine-tuning Meta's Massively Multilingual Speech model, which covers over 4,000 languages. Full fine-tuning needed roughly 370GB of RAM and 7 hours per epoch, which we didn't have, so I trained a light classifier head on embeddings from the frozen encoder instead. It lifted confidence on correct languages from 0.89 to 0.991, with signs it helped languages outside the training set too.",
    ],
    tech: ["PyTorch", "Meta MMS", "Google Colab TPU", "embeddings", "transfer learning"],
    result: "confidence 0.89 → 0.991",
    image: {
      src: "/images/projects/language-id.jpg",
      alt: "Hack 2025 participants in Sydney, with Global Recordings Network on the screen behind them",
      width: 820,
      height: 617,
    },
    links: { github: "https://github.com/nadunchandrabahu/Hack2025" },
  },
  {
    id: "mortgage-defaults",
    index: "04",
    category: "Statistical modelling",
    title: "Predicting Mortgage Defaults",
    description: [
      "A full modelling project in R on Fannie Mae's loan data: over 420,000 loans and 75 raw fields. I engineered a binary default target from the delinquency and status fields, then cut the 75 fields to a 13-predictor logistic regression using backward stepwise selection on AIC, handling multicollinearity along the way. The whole analysis is a reproducible Quarto report, written up in plain terms for homebuyers, lenders, and investors.",
    ],
    tech: ["R", "tidyverse", "ggplot2", "Quarto", "logistic regression"],
    result: "75 fields → 13-predictor model, 420,000+ loans",
    figure: "fields",
    links: { github: "https://github.com/nadunchandrabahu/Predicting-Mortgage-Defaults" },
  },
  {
    id: "pickl-hq",
    index: "05",
    category: "Full-stack e-commerce",
    title: "PICKL HQ",
    description: [
      "A pickleball-gear storefront I designed and built end to end. It's a headless setup: a React front end wired to Shopify's Storefront API and hosted on Cloudflare, with the branding, product system, and architecture all mine. Live in pre-launch while I finish the product imagery and content.",
    ],
    tech: ["React", "Shopify Storefront API", "Cloudflare"],
    result: "live in pre-launch · ~200 visitors/week",
    image: {
      src: "/images/projects/pickl-hq.jpg",
      alt: "The PICKL HQ home page: \"Gear worth playing for.\" with a Shop the range button",
      width: 1000,
      height: 427,
    },
    links: { live: "https://picklhq.com" },
    linkNote: "Store products may currently be unavailable due to supply issues.",
  },
  {
    id: "mil-survey",
    index: "06",
    category: "Research and writing",
    title: "Multi-Instance Learning: A Survey",
    description: [
      "An academic survey on Multi-Instance Learning, a weakly-supervised approach where models learn from group-level labels instead of labelled individual points. It maps the main families of methods and reviews published object-detection work including WSDDN and MIL-SERBoost.",
    ],
    tech: ["research", "technical writing"],
    figure: "bags",
    links: { github: "https://github.com/nadunchandrabahu/Multi-instance-learning-report" },
  },
];

export const projectsIntro = "Projects with real data, real constraints and a measured result.";

/** The project's working links, labelled, in button order. */
export const publicLinks = (project: Project): { label: string; href: string }[] =>
  LINK_KEYS.flatMap((key) => {
    const link = project.links[key];
    return typeof link === "string" ? [{ label: LINK_LABELS[key], href: link }] : [];
  });
