import type { NewsArticle } from "../types/news";
import type { LearningStyle } from "./lumora-store";

export type BloomCategory =
  | "AI"
  | "Technology"
  | "World"
  | "Business"
  | "Science"
  | "Career"
  | "Local";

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

// Original, evergreen educational examples. Do not present as reported news.
export const TODAY_BLOOMS: Bloom[] = [
  {
    id: "b1",
    category: "AI",
    title: "How smaller AI models make trade-offs",
    short: "Why a compact model can be useful without being the best model at every task.",
    why: "A useful introduction to the trade-offs behind everyday AI tools.",
    emoji: "🧠",
    explanations: {
      classic:
        "A smaller language model may need less memory and computing power than a larger one. It can be useful for focused tasks, but its accuracy and capabilities still need testing.",
      fun: "Think of a pocket librarian: easier to carry, with a smaller shelf of books. It may be great at your usual questions without knowing everything. 📚✨",
      deep: "Quantization reduces the numerical precision used to represent model weights. Distillation trains a smaller model using guidance from another model. Evaluate both quality and resource use on the actual task instead of relying only on model size.",
      professional:
        "Compare output quality, response latency, hardware requirements and privacy needs before choosing a model for a product. A smaller model is not automatically more accurate, cheaper or private.",
    },
    deep: {
      what: "Compact models and compression methods can help fit AI into constrained environments.",
      why: "Model selection is a practical engineering trade-off, not just a leaderboard contest.",
      bigger:
        "Some applications can combine on-device tasks with cloud services, depending on the needs and user permissions.",
      impact:
        "Try comparing two models on the same small set of representative tasks and measure quality as well as speed.",
      sources: ["Model size", "Quantization", "Task-specific evaluation"],
    },
  },
  {
    id: "b2",
    category: "Science",
    title: "Why qubits are difficult to control",
    short: "A look at the challenge of keeping fragile quantum information useful.",
    why: "Explore the science behind quantum computing without needing advanced mathematics.",
    emoji: "🔬",
    explanations: {
      classic:
        "A qubit is a unit of quantum information. Interactions with its surroundings can disturb its state, so engineers work to isolate, control and measure qubits carefully.",
      fun: "Imagine balancing a tiny spinning top on a shaky table. Keeping it steady long enough to do something useful is the challenge. 🔬",
      deep: "Decoherence describes loss of quantum coherence through interactions with the environment. Different qubit technologies have different control, temperature and error requirements. Error correction adds another layer of engineering.",
      professional:
        "Quantum engineering involves measurement, materials, controls and software. Compare technologies by error rates, operating conditions and scalability rather than a single headline.",
    },
    deep: {
      what: "Quantum hardware needs controlled states, reliable operations and measurements.",
      why: "Errors can compromise a computation unless they are managed.",
      bigger: "Different physical implementations have different strengths and challenges.",
      impact:
        "Learn the concepts of qubits, measurement and error correction before assessing new research claims.",
      sources: ["Qubits", "Decoherence", "Quantum error correction"],
    },
  },
  {
    id: "b3",
    category: "World",
    title: "Why methane matters for climate",
    short: "Understand why different greenhouse gases call for different approaches.",
    why: "A foundation for reading climate and energy stories critically.",
    emoji: "🌍",
    explanations: {
      classic:
        "Methane is a greenhouse gas emitted by sources such as agriculture, waste and fossil fuel production. Understanding where emissions come from helps people evaluate reduction strategies.",
      fun: "Think of the atmosphere as a shared room. Different gases affect how much heat stays inside, and reducing one source is only part of keeping the room comfortable.",
      deep: "Methane and carbon dioxide behave differently in the atmosphere. Comparing them requires specifying a time horizon and the measure of climate impact. Reducing methane does not replace reducing carbon dioxide.",
      professional:
        "Approaches include measuring emissions, detecting leaks and improving practices. The right solution depends on the source, monitoring quality and implementation costs.",
    },
    deep: {
      what: "Methane emissions are one part of human-caused climate change.",
      why: "Different sources require different monitoring and reduction methods.",
      bigger:
        "Climate policy considers multiple greenhouse gases and both short- and long-term effects.",
      impact:
        "When you see a climate agreement, check which gas, sectors, baseline and timeframe its target covers.",
      sources: ["Greenhouse gases", "Emissions measurement", "Climate time horizons"],
    },
  },
  {
    id: "b4",
    category: "Business",
    title: "Can a shorter workweek work?",
    short: "A planning question about productivity, workload and employee wellbeing.",
    why: "Connect workplace trends to measurable outcomes and career skills.",
    emoji: "💼",
    explanations: {
      classic:
        "A four-day workweek trial may change working hours or how hours are arranged. Its success depends on whether a team can still meet service and quality needs.",
      fun: "A shorter calendar sounds wonderful. But deleting Friday is not the same as deleting the work! Start by asking which meetings and tasks actually matter. 📅",
      deep: "Separate compressed schedules from reduced hours. Compare output quality, customer coverage, workload and wellbeing against a baseline. Consider whether results from one type of team apply to another.",
      professional:
        "Plan a trial with clear success measures, operational coverage and employee feedback. Avoid assuming productivity will rise just because the schedule changes.",
    },
    deep: {
      what: "Workweek design changes how teams allocate working time.",
      why: "Hours are not the only measure of useful output.",
      bigger: "Workplace experiments need evidence and context rather than universal predictions.",
      impact:
        "Compare different schedules using meaningful measures and a fair before-and-after baseline.",
      sources: ["Productivity measures", "Experiment design", "Employee wellbeing"],
    },
  },
  {
    id: "b5",
    category: "Local",
    title: "How green corridors connect a city",
    short: "Explore why parks, trees and pathways can be planned as connected spaces.",
    why: "An everyday urban-planning concept. This is not a report about your local council.",
    emoji: "🌱",
    explanations: {
      classic:
        "Green corridors connect planted or natural areas. Depending on the design, they can provide shade, walking routes and habitat for wildlife.",
      fun: "Imagine planning a little network of gardens instead of isolated islands of green. People and pollinators may both benefit. 🐝🌸",
      deep: "Urban planning weighs accessibility, shade, water management, habitat connectivity and maintenance. Outcomes depend on plant choice, climate, local needs and long-term upkeep.",
      professional:
        "A civic-tech project might map existing parks and evaluate where accessible walking connections or planting improvements could help.",
    },
    deep: {
      what: "Green corridors are a way to connect natural and planted spaces.",
      why: "Connected spaces can support access, wildlife and urban comfort when well designed.",
      bigger:
        "Urban infrastructure includes the natural environment as well as roads and buildings.",
      impact:
        "Use your city's actual planning documents to check whether a project exists and what it proposes.",
      sources: ["Urban ecology", "Accessible streets", "Green infrastructure"],
    },
  },
];

export const EXPLORE_BLOOMS: Record<string, Bloom[]> = {
  Trending: TODAY_BLOOMS,
  AI: TODAY_BLOOMS.filter((b) => b.category === "AI"),
  Technology: TODAY_BLOOMS.filter((b) => b.category === "Technology" || b.category === "AI"),
  Science: TODAY_BLOOMS.filter((b) => b.category === "Science"),
  Business: TODAY_BLOOMS.filter((b) => b.category === "Business"),
  World: TODAY_BLOOMS.filter((b) => b.category === "World"),
  Career: TODAY_BLOOMS.filter((b) => b.category === "Career" || b.category === "Business"),
};
