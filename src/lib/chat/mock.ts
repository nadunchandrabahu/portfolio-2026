import { about } from "@/content/about";
import { projects, type ProjectId } from "@/content/projects";
import { site } from "@/content/site";
import { skillDrawers } from "@/content/skills";
import { HUMOUR_DEFAULT, HUMOUR_PLAIN_MAX, HUMOUR_STEP, OPENING_SUGGESTIONS, type ChatResponse } from "./schema";

/**
 * Canned replies for CHAT_MOCK=true (CLAUDE.md 8.4), so the whole chat UI
 * and the gearbox choreography work before n8n exists. Keyword-matched, in
 * the assistant's voice (third person), and built only from the site's own
 * content: nothing here is a fact the page doesn't already state.
 */


type Rule = { match: RegExp; reply: (message: string) => ChatResponse };

const part = (id: string) => about.parts.find((p) => p.part === id);

const projectKeywords: [RegExp, ProjectId][] = [
  [/\b(nasa|field ?shift|space apps|farm|crop|satellite)/i, "field-shift"],
  [/\b(clinical|medical|nlp|abbreviation|bert)/i, "clinical-nlp"],
  [/\b(language id|endangered|speech|audio|mms)/i, "language-id"],
  [/\b(mortgage|loan|default)/i, "mortgage-defaults"],
  [/\bpickl/i, "pickl-hq"],
  [/\bgrow ?365/i, "grow365"],
  [/\b(multi-instance|mil survey|survey)/i, "mil-survey"],
];

function projectReply(id: ProjectId): ChatResponse {
  const p = projects.find((x) => x.id === id);
  if (!p) return fallback();
  const lines = [
    `${p.title} is one of Nadun's projects (${p.eyebrow}).`,
    p.result ? `The measured result: ${p.result}.` : null,
    p.tech.length ? `Built with ${p.tech.join(", ")}.` : null,
  ].filter(Boolean);
  return {
    reply: `${lines.join(" ")}\n\nIt's segment ${p.index} on the gearbox ring, and the card is in the Selected work section.`,
    actions: [
      { type: "focus", target: "ring" },
      { type: "highlightProject", id },
    ],
    suggestions: ["What else has he built?", "What's at the centre?"],
  };
}

function fallback(): ChatResponse {
  return {
    reply:
      "I can answer questions about Nadun's projects, background and skills, or how to reach him. I can also take the gearbox apart for you.",
    actions: [],
    suggestions: [...OPENING_SUGGESTIONS.slice(0, 3)],
  };
}

const rules: Rule[] = [
  {
    // "lights on", "turn off the light", "make it rain", "stop the rain", "dark mode"…
    match:
      /\b(lights?|lamp|led|bright|dark|rain\w*|gloomy)\b.*\b(on|off|mode|theme|please)\b|\b(turn|switch|make|stop|start)\b.*\b(lights?|rain\w*|dark)\b/i,
    reply: (message) => {
      const off = /\b(off|stop|no|without)\b/i.test(message);
      const actions: ChatResponse["actions"] = [];
      if (/\bdark\b/i.test(message) && !/\blights?\b/i.test(message)) {
        actions.push({ type: "lights", on: false }, { type: "rain", on: false });
      } else {
        if (/\b(lights?|lamp|led|bright)\b/i.test(message)) actions.push({ type: "lights", on: !off });
        if (/\brain\w*\b/i.test(message)) actions.push({ type: "rain", on: !off });
      }
      const said = actions.flatMap((a) =>
        a.type === "lights" || a.type === "rain" ? [`${a.type} ${a.on ? "on" : "off"}`] : [],
      );
      return {
        reply: `Done: ${said.join(", ")}. You can also flip the lights and rain any time with the two switches in the header.`,
        actions,
        suggestions: ["Show me the NASA project", "Take the gearbox apart"],
      };
    },
  },
  {
    match: /\b(mechanical|engineer\w*|background|story|career|end up)\b/i,
    reply: () => ({
      reply: [
        `Nadun trained as a mechanical engineer (Curtin University, delivered at SLIIT in Sri Lanka). ${part("engineering")?.line ?? ""}`,
        "He then did a Master of Data Science at Macquarie University. His work now runs from statistical modelling on large datasets to fine-tuning language models and evaluating AI agents.",
        "On the gearbox, watch the drive pass from the engineering planet through the mesh to the AI planet.",
      ].join("\n\n"),
      actions: [
        { type: "focus", target: "engineering" },
        { type: "spin", rpm: 30 },
        { type: "focus", target: "ai" },
      ],
      suggestions: ["Show me the NASA project", "What tools does he use?", "Take the gearbox apart"],
    }),
  },
  {
    match: /\b(apart|explode\w*|disassembl\w*|exploded|parts)\b/i,
    reply: () => ({
      reply:
        "Here it is in exploded view. The brass sun gear at the centre stands for faith. The four steel planets are mechanical engineering, statistics and data science, machine learning and AI, and building. The fixed outer ring carries his seven projects, one segment each.",
      actions: [
        { type: "focus", target: "overview" },
        { type: "explode", amount: 1 },
        { type: "spin", rpm: 8 },
      ],
      suggestions: ["Put it back together", "What's at the centre?", "Show it as a drawing"],
    }),
  },
  {
    match: /\b(together|reassembl\w*|assemble|reset|back)\b/i,
    reply: () => ({
      reply: "Back together, and control goes back to the page as you scroll.",
      actions: [{ type: "reset" }],
      suggestions: ["Take the gearbox apart", "Show me the NASA project"],
    }),
  },
  {
    match: /\b(blueprint|drawing|drafting)\b/i,
    reply: () => ({
      reply: "This is the engineering-drawing view: the same gearbox as a line drawing, with centre lines and two dimensions.",
      actions: [
        { type: "mode", value: "blueprint" },
        { type: "spin", rpm: 0 },
      ],
      suggestions: ["Put it back together", "Take the gearbox apart"],
    }),
  },
  {
    match: /\b(centre|center|sun|faith|cross|god|christian|ephesians|eph|verse)\b/i,
    reply: () => ({
      reply: `At the centre is the brass sun gear, engraved EPH 2:8, with a cross on the hub behind it. Nadun is a Christian, and his faith is what everything else turns around.\n\n"${site.verse.text}" (${site.verse.reference.replace(" · ", ", ")})`,
      actions: [
        { type: "explode", amount: 0 },
        { type: "focus", target: "sun" },
        { type: "spin", rpm: 4 },
      ],
      suggestions: ["How does a mechanical engineer end up in AI?", "What else has he built?"],
    }),
  },
  {
    match: /\b(contact|email|reach|hire|hiring|available|availability|resume|cv)\b/i,
    reply: () => ({
      reply: `Email is the fastest way to reach Nadun. The address and a copy button are in the Contact section. He's in ${site.location} and open to data and AI roles. He's also on LinkedIn and GitHub, and his resume is linked from the top of the page and the Contact section.`,
      actions: [{ type: "scrollTo", section: "contact" }],
      suggestions: ["What has he built?", "What tools does he use?"],
    }),
  },
  {
    match: /\b(skills?|tools?|stack|languages?|python|toolbox)\b/i,
    reply: () => ({
      reply: `His toolbox, by drawer: ${skillDrawers
        .map((d) => `${d.label.toLowerCase()} (${d.skills.slice(0, 4).join(", ")}${d.skills.length > 4 ? ", and more" : ""})`)
        .join("; ")}.`,
      actions: [{ type: "scrollTo", section: "skills" }],
      suggestions: ["Show me the NASA project", "How does a mechanical engineer end up in AI?"],
    }),
  },
  {
    match: /\b(projects?|built|build|work|portfolio)\b/i,
    reply: () => ({
      reply: `Seven projects sit on the ring, one segment each: ${projects.map((p) => `${p.index} ${p.title}`).join("; ")}.`,
      actions: [
        { type: "focus", target: "ring" },
        { type: "scrollTo", section: "work" },
      ],
      suggestions: ["Show me the NASA project", "Tell me about the clinical NLP project"],
    }),
  },
];

/**
 * Humour slider stand-ins: short lines of dry wit, never at anyone's expense.
 * Original lines, no film quotes. `light` is a wry aside (25-70%); `bold` is
 * a little more confident, with the faintest snark (75% and up). Varied on
 * purpose: understatement, neat reversals, deadpan asides, the gearbox.
 */
export const QUIPS = {
  light: [
    "Short answer: it works. That's usually the point.",
    "The gears did most of the talking there.",
    "Measured twice, like a proper engineer.",
    "No hype. Just the numbers.",
    "Fewer slides, more working parts.",
    "Turns out spreadsheets can be quietly dramatic.",
  ],
  bold: [
    "The spanner came first. It still gets used.",
    "I'd call it luck, but he'd show you the spreadsheet.",
    "Confident? Sure. He also checked the numbers.",
    "Smooth, tested and still in one piece. The gearbox too.",
    "He doesn't do hype. He does results, then shrugs.",
    "Ask nicely and I'll even spin the gears for you.",
    "Plan, build, test, ship. No dramatic monologue required.",
  ],
} as const;

/** Stable per message, so a test (or a repeated question) gets the same answer. */
const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * Put the line somewhere natural: up front, after the first sentence, or at
 * the end. Paragraph breaks in the reply are kept.
 */
function insertQuip(reply: string, quip: string, slot: number): string {
  if (slot === 0) return `${quip} ${reply}`;
  if (slot === 1) {
    const firstSentence = /^(.+?[.?])\s+(?=\S)/.exec(reply);
    if (firstSentence) return `${firstSentence[1]} ${quip} ${reply.slice(firstSentence[0].length)}`;
  }
  return `${reply} ${quip}`;
}

/**
 * Below 25% the real bot only shifts a word here and there, which canned
 * replies can't imitate, so the mock stays plain there.
 */
const QUIP_MIN = 25;

/**
 * From 25%, add one line of wit, more often the higher the slider: about half
 * the replies at 25%, two in three at 50%, every reply at 100%. Never on faith
 * answers: those stay sincere at any setting.
 */
function withHumour(reply: ChatResponse, message: string, humour: number): ChatResponse {
  const plain = { ...reply, humour };
  if (humour <= HUMOUR_PLAIN_MAX || humour < QUIP_MIN) return plain;
  if (reply.actions.some((a) => a.type === "focus" && a.target === "sun")) return plain;
  const h = hash(message);
  const chance = 0.5 + (0.5 * (humour - QUIP_MIN)) / (100 - QUIP_MIN);
  if ((h % 100) / 100 >= chance) return plain;
  const pool = humour >= 75 ? QUIPS.bold : QUIPS.light;
  return { ...plain, reply: insertQuip(reply.reply, pool[h % pool.length] ?? "", (h >>> 3) % 3) };
}

const snap = (n: number) => Math.min(100, Math.max(0, Math.round(n / HUMOUR_STEP) * HUMOUR_STEP));
const HUMOUR_WORDS = /\b(humou?r|funn(y|ier)|jokes?|joking|serious|snark(y|ier)?|sarcas\w*)\b/i;

/**
 * A request to change the humour setting, typed instead of using the slider:
 * "set humour to 80%", "be funnier", "less funny", "no jokes", "max humour".
 * Returns the new setting, or null if the message isn't about humour.
 */
export function requestedHumour(message: string, current: number): number | null {
  if (!HUMOUR_WORDS.test(message)) return null;
  // A number counts only next to a humour word, or written as a percentage.
  const number = /\b(?:humou?r|funn\w*|jokes?|snark\w*)\b\D{0,15}?(\d{1,3})|(\d{1,3})\s*%/i.exec(message);
  if (number) return snap(Number(number[1] ?? number[2]));
  if (/\b(no jokes|stop joking|be serious|serious mode|humou?r off|no humou?r)\b/i.test(message)) return 0;
  if (/\b(max(imum)? (humou?r|snark)|full snark|as funny as)\b/i.test(message)) return 100;
  if (/\b(less|fewer|tone (it )?down|dial (it )?(back|down))\b/i.test(message)) return snap(current - 25);
  if (/\b(more|funnier|crank|turn (it )?up|dial (it )?up|snarkier)\b/i.test(message)) return snap(current + 25);
  return null;
}

function humourChangeReply(value: number): ChatResponse {
  const reply =
    value <= HUMOUR_PLAIN_MAX
      ? `Done: humour is at ${value}%. Straight answers from here.`
      : `Humour is now at ${value}%. Ask away.`;
  return { reply, actions: [], suggestions: ["Show me the NASA project", "What has he built?"] };
}

export function mockReply(message: string, humour: number = HUMOUR_DEFAULT): ChatResponse {
  const requested = requestedHumour(message, humour);
  if (requested !== null) return withHumour(humourChangeReply(requested), message, requested);
  return withHumour(plainReply(message), message, humour);
}

function plainReply(message: string): ChatResponse {
  for (const [pattern, id] of projectKeywords) {
    if (pattern.test(message)) return projectReply(id);
  }
  for (const rule of rules) {
    if (rule.match.test(message)) return rule.reply(message);
  }
  return fallback();
}
