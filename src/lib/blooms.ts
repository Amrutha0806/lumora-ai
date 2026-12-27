import type { NewsArticle } from "../types/news";
import type { LearningStyle } from "./lumora-store";

export type BloomCategory = "AI" | "Technology" | "World" | "Business" | "Science" | "Career" | "Local";

export interface Bloom {
  id: string;
  article?: NewsArticle;
  category: BloomCategory;
  title: string;
  short: string;
  why: string;
  sensitive?: boolean;
  emoji: string;
  explanations: Record<LearningStyle, string>;
  deep: {
    what: string;
    why: string;
    bigger: string;
    impact: string;
    sources: string[];
  };
}

export const TODAY_BLOOMS: Bloom[] = [
  {
    id: "b1",
    category: "AI",
    title: "Small models are quietly winning",
    short: "Tiny on-device AI models now rival giants on everyday tasks.",
    why: "Matches your interest in AI and the shift could change how every app feels.",
    emoji: "🧠",
    explanations: {
      classic: "New 'small language models' run on your phone and handle most chat, summarising and search tasks that used to need the cloud. They're cheaper, faster and more private.",
      fun: "Imagine if your phone had a tiny librarian living inside it — no Wi-Fi needed. That's basically what's happening. The giant cloud-brain is getting a pocket-sized cousin who's almost as smart and way more polite about your data. 📚✨",
      deep: "Distillation, quantization and mixture-of-experts have pushed sub-3B parameter models past last year's 70B benchmarks on reasoning subsets. The economic curve favours edge inference: lower latency, near-zero marginal cost and a privacy story regulators love.",
      professional: "Edge AI lowers cost per query by ~90% for routine tasks. If you ship product, plan a hybrid stack: small model on-device for drafts, large model in cloud for heavy reasoning. Roles to watch: ML compiler engineers, on-device evaluation.",
    },
    deep: {
      what: "Open-source small models (1B–8B params) released this quarter match GPT-3.5-class quality on common benchmarks while running locally.",
      why: "It changes the unit economics of AI products and unlocks offline, private experiences.",
      bigger: "Compute shifts from data centres to the device in your pocket — similar to how mp3 + iPod reshaped music.",
      impact: "Expect a wave of private assistants, offline tools, and a re-pricing of cloud AI APIs over the next 12 months.",
      sources: ["Hugging Face leaderboards", "Apple ML Research", "Ollama community"],
    },
  },
  {
    id: "b2",
    category: "Science",
    title: "Room-temperature quantum hint",
    short: "Researchers held a quantum state stable at near-room temperature for milliseconds.",
    why: "Trending in science and connects to your curiosity about how the world works.",
    emoji: "🔬",
    explanations: {
      classic: "Quantum computers normally need to be colder than space. A new technique kept a 'qubit' stable for milliseconds at much warmer temperatures — a small but meaningful step.",
      fun: "Quantum computers are basically the divas of the tech world: they only perform if it's colder than Pluto. Scientists just convinced one to sing at room temperature… for a few milliseconds. Standing ovation, even if she fainted right after. 🎤❄️",
      deep: "Nitrogen-vacancy centres in diamond exhibited coherence times >1ms at ~290K under a new dynamical decoupling sequence. Still far from fault-tolerant thresholds, but the path no longer requires dilution refrigerators for every node.",
      professional: "If room-temperature qubits mature, the hardware moat of incumbents shrinks. Watch materials startups; skills in solid-state physics + control engineering will compound in value.",
    },
    deep: {
      what: "A diamond-based qubit stayed coherent for over a millisecond at ~17°C.",
      why: "Cooling is the single biggest cost of quantum hardware; removing it changes the whole industry.",
      bigger: "Quantum could one day crack today's encryption and design new drugs — but only if it scales.",
      impact: "Years from products, but a credible roadmap toward affordable quantum modules.",
      sources: ["Nature Physics", "Delft QuTech updates"],
    },
  },
  {
    id: "b3",
    category: "World",
    title: "A surprise climate agreement",
    short: "Two major economies signed a methane reduction pact ahead of schedule.",
    why: "Important global update — affects energy, food prices and policy worldwide.",
    emoji: "🌍",
    explanations: {
      classic: "Two of the world's largest economies committed to cutting methane emissions faster than planned. Methane is a powerful but short-lived greenhouse gas, so cuts here cool the planet quickly.",
      fun: "Methane is climate change's hyperactive cousin — disappears fast, but hits hard while it's around. Two big countries just agreed to send it to its room early. Quietly, one of the most useful climate moves this year. 🐄💨",
      deep: "The pact targets a 35% methane reduction by 2030 across oil, gas and agriculture. Because methane has ~80x the warming potency of CO₂ over 20 years, near-term cuts deliver outsized cooling and buy time for slower CO₂ transitions.",
      professional: "Energy companies face new reporting and leak-detection requirements. Demand rises for satellite monitoring, sensor networks and carbon accounting platforms.",
    },
    deep: {
      what: "A bilateral pact to cut methane 35% by 2030 across major sectors.",
      why: "Methane is the highest-leverage near-term climate lever we have.",
      bigger: "Sets a template other nations are likely to follow into the next climate summit.",
      impact: "Expect new rules for oil & gas, more satellite monitoring, and food-system shifts.",
      sources: ["UNEP", "IEA methane tracker"],
    },
  },
  {
    id: "b4",
    category: "Business",
    title: "The 4-day week, quietly normalised",
    short: "Three more countries report productivity gains after national 4-day-week trials.",
    why: "Career-relevant and reshaping how work feels for millions.",
    emoji: "💼",
    explanations: {
      classic: "Companies in three more countries finished trials of a 4-day work week. Most kept productivity steady or higher, and workers reported much less burnout.",
      fun: "Imagine telling 2019-you that Fridays would just… disappear. And nothing exploded. In fact, things got better. Your future calendar is breathing a sigh of relief. 🛋️📅",
      deep: "Across ~120 firms, output remained within ±2% while attrition fell 30–50%. The mechanism appears to be ruthless meeting reduction and async-first workflows, not magic — meaning gains are dependent on operational discipline.",
      professional: "If your industry adopts this, expect higher expectations per working hour and stronger focus on async written communication. Builders: tools that compress meetings and meetings-as-docs will boom.",
    },
    deep: {
      what: "National 4-day-week trials wrapped with positive results in three new countries.",
      why: "It challenges the assumption that hours = output.",
      bigger: "Part of a longer arc: industrial-era schedules slowly giving way to knowledge-era rhythms.",
      impact: "More companies will pilot it; meeting culture is the real bottleneck.",
      sources: ["4 Day Week Global", "OECD labour reports"],
    },
  },
  {
    id: "b5",
    category: "Local",
    title: "Your region: a green-corridor plan",
    short: "Local council approved a network of urban green corridors and pollinator paths.",
    why: "Picked because of your location preference and your interest in everyday changes.",
    emoji: "🌱",
    explanations: {
      classic: "Your local council approved a plan to connect parks with green walking corridors and pollinator-friendly plants — making cities cooler and friendlier to bees.",
      fun: "Picture your city, but with secret bee highways. That's the energy. The pigeons are thrilled. The bees are forming a union. 🐝🌸",
      deep: "Urban heat island mitigation, biodiversity corridors and active-transport planning are converging in a single municipal initiative. Co-benefits include stormwater absorption and modest property value uplift along corridors.",
      professional: "Opportunities for landscape architects, urban planners, and civic-tech builders working on mapping and citizen reporting tools.",
    },
    deep: {
      what: "A multi-year plan to connect green spaces with walkable, pollinator-friendly corridors.",
      why: "Cities are getting hotter; green infrastructure is one of the cheapest fixes.",
      bigger: "Part of a global shift toward 15-minute, biodiverse cities.",
      impact: "Cooler streets, more wildlife, modest property and wellbeing gains nearby.",
      sources: ["Local council briefing", "C40 Cities reports"],
    },
  },
];

export const EXPLORE_BLOOMS: Record<string, Bloom[]> = {
  Trending: TODAY_BLOOMS,
  AI: TODAY_BLOOMS.filter(b => b.category === "AI"),
  Technology: TODAY_BLOOMS.filter(b => b.category === "Technology" || b.category === "AI"),
  Science: TODAY_BLOOMS.filter(b => b.category === "Science"),
  Business: TODAY_BLOOMS.filter(b => b.category === "Business"),
  World: TODAY_BLOOMS.filter(b => b.category === "World"),
  Career: TODAY_BLOOMS.filter(b => b.category === "Career" || b.category === "Business"),
};
