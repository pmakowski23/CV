import { sidebarSections, work } from "./config";

export const intro =
  "Tech lead and fullstack engineer. I build AI products, and the agent workflows that ship them safely.";

const legalAi: (typeof work)[number] = {
  period: "2026 now",
  company: "Legal AI product",
  tech: "AI agents, LLM evals, Mastra, Langfuse<br>TS, React, TanStack Start, Tailwind, PostgreSQL, Playwright",
  bullets: [
    "Building AI agents that review contracts for legal teams",
    "AI changes don't merge until their quality tests pass",
    "Type checks take 3 seconds instead of 33",
    "The full end-to-end test run takes about 1 hour instead of almost 5",
  ],
};

/** Every job on the home page. The current one is not in the CV yet. */
export const jobs = [legalAi, ...work];

export const education = {
  school: "Lodz University of Technology",
  degree: "Engineering degree in Applied Computer Science",
  period: "Oct 2019 to Mar 2024",
} as const;

interface Result {
  figure: string;
  text: string;
  company: string;
  detail?: string;
  /** Percentage growth, drawn as a before and after thread. */
  growth?: number;
}

export const results: Result[] = [
  {
    figure: "+40%",
    text: "team performance over six months",
    company: "SINOM",
    detail: "I was the technical team lead.",
    growth: 40,
  },
  {
    figure: "+30%",
    text: "user retention within six months",
    company: "Codema",
    growth: 30,
  },
  {
    figure: "100,000s",
    text: "of PLN saved every year",
    company: "Procter & Gamble",
    detail: "I found and fixed a Salesforce licensing issue in my first three months.",
  },
  {
    figure: "1,000s",
    text: "of standards analyzed with an AI pipeline",
    company: "Massive rocket",
  },
];

/** What counts as "used it there", matched against each job's `tech` line. */
const toolPatterns: Record<string, RegExp> = {
  React: /\bReact\b(?! (native|Router|Hook))/i,
  "CI/CD": /CI\/CD/,
  "Node.js": /\bNode\b|NestJS/,
  TypeScript: /\bTS\b/,
  "React Native": /React native/i,
  Sass: /\bS[AC]SS\b/,
  Agile: /\bAgile\b/,
  AI: /\bAI\b/,
  NestJS: /NestJS/,
  "Next.js": /NextJs/i,
  GraphQL: /Graphql/i,
  PostgreSQL: /PostgreSQL/,
  Redis: /Redis/,
  Docker: /Docker/,
  AWS: /\bAWS\b/,
  Azure: /Azure/,
  Tailwind: /Tailwind/,
  Jest: /\bJest\b/,
  WordPress: /WordPress/,
  Salesforce: /Salesforce/,
};

export const tools = Object.entries(toolPatterns)
  .map(([name, pattern]) => ({
    name,
    usedAt: jobs.map((job) => pattern.test(job.tech)),
  }))
  .sort((a, b) => count(b.usedAt) - count(a.usedAt));

function count(flags: boolean[]) {
  return flags.filter(Boolean).length;
}

const sectionItems = (title: string) =>
  sidebarSections.find((section) => section.title === title)?.items ?? [];

/** Already in the chart, or meaningless outside its line in the CV. */
const skipped = new Set(["ts", "headless", ...tools.map((tool) => tool.name.toLowerCase())]);

/** Tech stack entries that the tool chart does not already show. */
export const otherTools = sectionItems("Tech stack")
  .flatMap((line) => line.split(" | "))
  .filter((name) => !skipped.has(name.toLowerCase()));

export const softSkills = sectionItems("Soft skills");
export const languages = sectionItems("Languages");
