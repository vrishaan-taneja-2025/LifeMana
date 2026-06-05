import { xpForDifficulty } from "../database/db.js";

const FACTION_LIBRARY = [
  { name: "Forge of Builders", focus: "personal projects, coding, apps, portfolio builds, shipping", class: "Builder", subclass: "Project Architect" },
  { name: "Order of Intelligence", focus: "academics, GATE, exams, revision, theory, problem sets", class: "Scholar", subclass: "Research Tactician" },
  { name: "Iron Vanguard", focus: "fitness, gym, running, health, discipline, consistency", class: "Warrior", subclass: "Discipline Vanguard" },
  { name: "Order of Wisdom", focus: "CAPF, UPSC, polity, current affairs, essays, defence aptitude", class: "Strategist", subclass: "Civic Sentinel" },
  { name: "Guild of Momentum", focus: "placements, DSA, aptitude, interviews, career, communication", class: "Merchant", subclass: "Growth Strategist" }
];

const FACTION_ALIASES = {
  "Order of Knowledge": "Order of Intelligence",
  "Academy of Intelligence": "Order of Wisdom"
};

const CHALLENGE_LEVELS = {
  1: {
    label: "Level 1",
    standard: "12th-class equivalent",
    instruction: "Keep quests approachable, foundational, and suitable for 12th-class equivalent effort. Use small recall, basics, short practice blocks, and clear proof."
  },
  2: {
    label: "Level 2",
    standard: "UG equivalent",
    instruction: "Make quests undergraduate-level: more analytical, implementation-heavy, timed, and requiring applied practice with proof."
  },
  3: {
    label: "Level 3",
    standard: "PG equivalent",
    instruction: "Make quests postgraduate-level: rigorous, research-like, synthesis-heavy, multi-step, and requiring deeper proof or output."
  }
};

function challengeContext(level) {
  return CHALLENGE_LEVELS[Number(level)] || CHALLENGE_LEVELS[1];
}

function splitList(value) {
  return String(value || "")
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function hourLabelFromSeed(seed) {
  try {
    const d = new Date(seed);
    if (isNaN(d)) return "";
    const h = d.getHours();
    if (h >= 5 && h < 12) return "Morning";
    if (h >= 12 && h < 17) return "Afternoon";
    if (h >= 17 && h < 21) return "Evening";
    return "Night";
  } catch {
    return "";
  }
}

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function questFingerprint(quest) {
  return normalizeText(`${quest.title} ${quest.description}`);
}

function isDuplicateQuest(candidate, existingFingerprints) {
  const candidateFingerprint = questFingerprint(candidate);
  return existingFingerprints.some((fingerprint) => candidateFingerprint === fingerprint);
}

function filterUniqueQuests(quests, existingQuests = []) {
  const existingFingerprints = Array.from(
    new Set(existingQuests.map((quest) => questFingerprint(quest)))
  );
  const unique = quests.filter((quest) => !isDuplicateQuest(quest, existingFingerprints));
  return unique.length ? unique : quests;
}

function includesAny(text, terms) {
  return terms.some((term) => text.includes(term));
}

function skillForGoal(goal) {
  const text = String(goal || "").toLowerCase();
  if (includesAny(text, ["react", "redis", "code", "program", "developer", "build", "project", "portfolio", "app"])) return "Programming";
  if (includesAny(text, ["exam", "gate", "study", "revision", "cn", "dbms", "semester", "assignment"])) return "Academics";
  if (includesAny(text, ["capf", "upsc", "polity", "current affairs", "essay", "defence"])) return "Academics";
  if (includesAny(text, ["placement", "dsa", "aptitude", "interview", "communicat", "speak", "presentation"])) return "Communication";
  if (includesAny(text, ["fitness", "gym", "run", "health"])) return "Fitness";
  if (includesAny(text, ["lead", "team"])) return "Leadership";
  return "Discipline";
}

function factionForGoal(goal) {
  const text = String(goal || "").toLowerCase();
  if (includesAny(text, ["placement", "placements", "dsa", "interview", "career", "resume", "aptitude", "communication"])) return FACTION_LIBRARY[4];
  if (includesAny(text, ["capf", "upsc", "polity", "current affairs", "essay", "defence", "defense", "geography", "history"])) return FACTION_LIBRARY[3];
  if (includesAny(text, ["react", "redis", "project", "personal project", "portfolio", "build", "code", "program", "app", "ship"])) return FACTION_LIBRARY[0];
  if (includesAny(text, ["gate", "exam", "study", "revision", "cn", "dbms", "os", "toc", "compiler", "math"])) return FACTION_LIBRARY[1];
  if (includesAny(text, ["fitness", "discipline", "routine"])) return FACTION_LIBRARY[2];
  return FACTION_LIBRARY[0];
}

export function factionNameForGoal(goal) {
  return factionForGoal(goal).name;
}

function goalKey(goal) {
  return String(goal || "life-upgrade").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function chooseIdentity(goals, skills) {
  const goalText = `${goals.join(" ")} ${skills.join(" ")}`;
  const faction = factionForGoal(goalText);
  return [faction.class, faction.subclass, faction.name];
}

function minutesForLevel(level, hours) {
  const availableMinutes = Math.max(30, Number(hours || 1) * 60);
  const target = 25 + Math.min(level - 1, 20) * 3;
  return Math.round(Math.min(target, availableMinutes * 0.55));
}

function dailyDifficulty(level, index, challengeLevel = 1) {
  if (Number(challengeLevel) >= 3) return index === 0 ? "hard" : "medium";
  if (Number(challengeLevel) === 2) return index === 0 || level >= 7 ? "medium" : "easy";
  if (index === 0) return level >= 5 ? "hard" : "medium";
  if (index === 1) return level >= 9 ? "medium" : "easy";
  return "easy";
}

function buildQuest({ title, description, type, difficulty, goal, level }) {
  const faction = factionForGoal(goal);
  return {
    title,
    description,
    type,
    difficulty,
    xpReward: xpForDifficulty(difficulty, level),
    skill: skillForGoal(goal),
    goalKey: goalKey(goal),
    faction: faction.name
  };
}

function detailForGoal(goal, currentSituation = []) {
  const goalText = String(goal || "").toLowerCase();
  const relatedSituation =
    currentSituation.find((item) => {
      const itemText = item.toLowerCase();
      return goalText.split(/\s+/).some((word) => word.length > 2 && itemText.includes(word));
    }) || currentSituation[0] || goal;

  if (includesAny(goalText, ["capf", "upsc", "polity", "current affairs", "essay", "defence", "defense"])) {
    return {
      action: `complete one CAPF-focused study block from ${relatedSituation}`,
      proof: "write 5 crisp notes, 3 current-affairs links, and one answer outline",
      weekly: `finish one CAPF module linked to ${relatedSituation}`
    };
  }

  if (includesAny(goalText, ["gate", "exam", "cn", "dbms", "study"])) {
    return {
      action: `revise one weak concept from ${relatedSituation}`,
      proof: "write 5 recall questions and solve 3 previous-year style problems",
      weekly: `finish one chapter/module linked to ${relatedSituation}`
    };
  }

  if (includesAny(goalText, ["placement", "career", "interview", "dsa", "aptitude"])) {
    return {
      action: "solve one aptitude set and review mistakes",
      proof: "write the mistake pattern plus one interview-ready explanation",
      weekly: "complete one timed aptitude/interview practice block"
    };
  }

  if (includesAny(goalText, ["react", "redis", "project", "build", "code", "program", "portfolio", "app"])) {
    return {
      action: `ship one small implementation step for ${relatedSituation}`,
      proof: "commit or document the exact behavior that now works",
      weekly: `finish one visible feature or command for ${relatedSituation}`
    };
  }

  if (includesAny(goalText, ["communication", "speak", "presentation"])) {
    return {
      action: "record a 2-minute explanation of one topic",
      proof: "note one clarity improvement and repeat once",
      weekly: "prepare and deliver one structured explanation"
    };
  }

  if (includesAny(goalText, ["fitness", "health", "gym"])) {
    return {
      action: "complete a short workout block",
      proof: "log sets, reps, or minutes honestly",
      weekly: "hit three planned movement sessions"
    };
  }

  return {
    action: `make one visible step toward ${goal}`,
    proof: "write what changed and the next action",
    weekly: `finish one milestone for ${goal}`
  };
}

async function askGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "text-bison-001";
  if (!apiKey) return null;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta2/models/${model}:generateText?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: { text: prompt },
        temperature: 0.8,
        maxOutputTokens: 1024
      }),
      signal: AbortSignal.timeout(12000)
    }
  );

  if (!response.ok) return null;
  const data = await response.json();
  return data?.candidates?.[0]?.output || null;
}

async function askOllama(prompt) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "llama3.1";
  const factionContext = FACTION_LIBRARY.map(({ name, focus, class: className, subclass }) => ({ name, focus, class: className, subclass }));
  const challenge = challengeContext(prompt.challengeLevel);
  const request = async () => {
    if (process.env.OLLAMA_ENABLED !== "true") return null;
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        prompt: `Create a Life RPG plan as strict JSON. Use this schema:
{
  "class": "string",
  "subclass": "string",
  "faction": "string",
  "storyArcs": [{"title":"string","goalKey":"kebab-case","faction":"string","description":"string"}],
  "dailyQuests": [{"title":"string","description":"string","type":"daily","difficulty":"easy|medium|hard","skill":"Programming|Academics|Fitness|Communication|Discipline|Leadership","goalKey":"kebab-case","faction":"string"}],
  "weeklyQuests": [{"title":"string","description":"string","type":"weekly","difficulty":"medium|hard","skill":"Programming|Academics|Fitness|Communication|Discipline|Leadership","goalKey":"kebab-case","faction":"string"}],
  "epicQuests": [{"title":"string","description":"string","type":"epic","difficulty":"epic","skill":"Programming|Academics|Fitness|Communication|Discipline|Leadership","goalKey":"kebab-case","faction":"string"}],
  "boss": {"name":"string","description":"string","maxHp":100,"currentHp":100,"xpReward":300}
}
Make quests concrete, small, and directly tied to the matching goalKey. Avoid generic "work on goal" wording. Every quest must include a measurable proof of completion.
Use only these faction contexts when assigning factions: ${JSON.stringify(factionContext)}
Challenge calibration: ${challenge.label} (${challenge.standard}). ${challenge.instruction}
Input: ${JSON.stringify(prompt)}`
      }),
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) return null;
    const data = await response.json();
    return data.response;
  };

  const raw = await request().catch(() => null);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }

  const geminiRaw = await askGemini(`Create a Life RPG plan as strict JSON. Use this schema:
{
  "class": "string",
  "subclass": "string",
  "faction": "string",
  "storyArcs": [{"title":"string","goalKey":"kebab-case","faction":"string","description":"string"}],
  "dailyQuests": [{"title":"string","description":"string","type":"daily","difficulty":"easy|medium|hard","skill":"Programming|Academics|Fitness|Communication|Discipline|Leadership","goalKey":"kebab-case","faction":"string"}],
  "weeklyQuests": [{"title":"string","description":"string","type":"weekly","difficulty":"medium|hard","skill":"Programming|Academics|Fitness|Communication|Discipline|Leadership","goalKey":"kebab-case","faction":"string"}],
  "epicQuests": [{"title":"string","description":"string","type":"epic","difficulty":"epic","skill":"Programming|Academics|Fitness|Communication|Discipline|Leadership","goalKey":"kebab-case","faction":"string"}],
  "boss": {"name":"string","description":"string","maxHp":100,"currentHp":100,"xpReward":300}
}
Make quests concrete, small, and directly tied to the matching goalKey. Avoid generic "work on goal" wording. Every quest must include a measurable proof of completion.
Use only these faction contexts when assigning factions: ${JSON.stringify(factionContext)}
Challenge calibration: ${challenge.label} (${challenge.standard}). ${challenge.instruction}
Input: ${JSON.stringify(prompt)}`);

  if (!geminiRaw) return null;
  try {
    const parsed = JSON.parse(geminiRaw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

async function askOllamaForQuestDraft(input) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "llama3.1";
  const factionContext = FACTION_LIBRARY.map(({ name, focus, class: className, subclass }) => ({ name, focus, class: className, subclass }));
  const challenge = challengeContext(input.challengeLevel);
  const existingQuestSummary = (input.existingQuests || [])
    .slice(0, 5)
    .map((quest) => `- ${quest.title}: ${quest.description}`)
    .join("\n");
  const existingQuestsPrompt = existingQuestSummary
    ? `Avoid repeating these existing quests:\n${existingQuestSummary}\n\n`
    : "";

  const bodyPrompt = `Create one Life RPG quest draft as strict JSON:
{
  "title":"specific, punchy title",
  "description":"concrete task with measurable proof of completion",
  "type":"daily|weekly|epic",
  "difficulty":"easy|medium|hard|epic",
  "skill":"Programming|Academics|Fitness|Communication|Discipline|Leadership"
}
Tie it to the selected faction, the user's long-term goals, current situation, skills to improve, and story arcs. Use the user's real life context to make the quest feel like a specific, measurable step toward their campaign.

${existingQuestsPrompt}Important guidance for the model: avoid repeating the same template phrasing verbatim (for example: do NOT repeatedly output the exact phrases "12th-class equivalent", "Finish one focused block", or literal "Proof: write the mistake pattern plus one interview-ready explanation"). Instead, vary wording across outputs — use specific minutes, deliverables, examples of proof, or short measurable outputs. Prefer concrete verbs (study, implement, record, solve, push, summarize) and concrete proof (commit link, 5 solved problems, 2-minute recording, written notes, one functioning API endpoint).

Use only these faction contexts: ${JSON.stringify(factionContext)}
Challenge calibration: ${challenge.label} (${challenge.standard}). ${challenge.instruction}
Input: ${JSON.stringify(input)}`;

  const request = async () => {
    if (process.env.OLLAMA_ENABLED !== "true") return null;
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        prompt: bodyPrompt
      }),
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) return null;
    const data = await response.json();
    return data.response;
  };

  const raw = await request().catch(() => null);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }

  const geminiRaw = await askGemini(bodyPrompt);
  if (!geminiRaw) return null;

  try {
    const parsed = JSON.parse(geminiRaw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function fallbackQuestDraft(input) {
  const level = Number(input.currentLevel || 1);
  const challenge = challengeContext(input.challengeLevel);
  const faction = input.faction || factionNameForGoal(input.arcTitle || input.idea);
  const factionInfo = FACTION_LIBRARY.find((item) => item.name === faction);
  const goal = input.arcTitle?.replace(/ campaign$/i, "") || input.factionFocus || factionInfo?.focus || faction;
  const type = input.type || "daily";
  const difficulty = input.difficulty || (type === "epic" ? "epic" : type === "weekly" ? (Number(input.challengeLevel) >= 3 ? "hard" : "medium") : dailyDifficulty(level, 0, input.challengeLevel));
  const skill = input.skill || skillForGoal(`${goal} ${input.idea || ""}`);
  const detail = detailForGoal(goal, splitList(input.currentSituation));
  const idea = String(input.idea || "").trim();
  const titleAction = idea || detail.action;
  const focusMinutes = minutesForLevel(level, input.availableHours || 1);

  // Create a few alternative phrasing templates and pick one deterministically
  const templates = [
    `${focusMinutes} minutes – ${detail.action}. Proof: ${detail.proof}.`,
    `Do a focused ${Math.max(10, Math.round(focusMinutes / 2))}-minute block: ${detail.action}. Proof: ${detail.proof}.`,
    `${detail.action}. Deliverable: ${detail.proof}. Suggested time: ${focusMinutes} minutes.`,
    `Complete a short, visible step: ${detail.action}. Evidence: ${detail.proof}. Estimated time ${focusMinutes} minutes.`
  ];

  // Use generationSeed when provided to vary picks by time
  const seedSource = String(input.generationSeed || goal + idea || "");
  const pickBase = Math.abs(seedSource.split("").reduce((s, c) => s + c.charCodeAt(0), 0) || 0);
  const pick = pickBase % templates.length;
  const chosen = templates[pick];

  const levelAdvice = Number(input.challengeLevel) >= 3 ? "Add a short synthesis note or extra challenge output" : Number(input.challengeLevel) === 2 ? "Include applied practice and a short review" : "Keep the proof concrete and short";

  return {
    title: `${input.arcTitle ? goal : faction}: ${titleAction}`.replace(/\s+/g, " ").trim(),
    description: `${chosen} ${levelAdvice}.`,
    type,
    difficulty,
    skill,
    faction
  };
}

export async function generateQuestDraft(input) {
  try {
    const ollamaDraft = await askOllamaForQuestDraft(input);
    const fallback = fallbackQuestDraft(input);
    const draft = ollamaDraft
      ? {
          ...fallback,
          ...ollamaDraft,
          type: ollamaDraft.type || fallback.type,
          difficulty: ollamaDraft.difficulty || fallback.difficulty,
          skill: ollamaDraft.skill || fallback.skill,
          faction: input.faction || fallback.faction
        }
      : fallback;

    if (input.existingQuests && isDuplicateQuest(draft, input.existingQuests)) {
      return {
        ...draft,
        title: `${draft.title} — alternate step`,
        description: `${draft.description} This is a different angle than the existing campaign quests.`
      };
    }

    return draft;
  } catch {
    // Draft generation should never block manual quest creation.
  }

  const fallback = fallbackQuestDraft(input);
  return input.existingQuests && isDuplicateQuest(fallback, input.existingQuests)
    ? {
        ...fallback,
        title: `${fallback.title} — alternate step`,
        description: `${fallback.description} This is a different angle than the existing campaign quests.`
      }
    : fallback;
}

function normalizePlan(plan, input, level) {
  const goals = splitList(input.goals || input.mainGoals);
  const fallback = buildFallbackPlan(input);
  const merged = { ...fallback, ...plan };

  merged.storyArcs = (merged.storyArcs || fallback.storyArcs).map((arc, index) => {
    const goal = goals.find((item) => goalKey(item) === arc.goalKey) || goals[index] || arc.title?.replace(" Campaign", "") || "Life Upgrade";
    const faction = arc.faction || factionForGoal(goal).name;
    return {
      title: arc.title || `${goal} Campaign`,
      goalKey: arc.goalKey || goalKey(goal),
      faction,
      description: arc.description || `A campaign for measurable progress toward ${goal}.`
    };
  });

  for (const bucket of ["dailyQuests", "weeklyQuests", "epicQuests"]) {
    merged[bucket] = (merged[bucket] || []).map((quest, index) => {
      const goal = goals.find((item) => goalKey(item) === quest.goalKey) || goals[index % Math.max(goals.length, 1)] || "Life Upgrade";
      const difficulty = quest.difficulty || dailyDifficulty(level, index);
      return buildQuest({
        title: quest.title,
        description: quest.description,
        type: quest.type || bucket.replace("Quests", ""),
        difficulty,
        goal,
        level
      });
    });
  }

  return merged;
}

export function buildFallbackPlan(input) {
  const goals = splitList(input.goals || input.mainGoals);
  const current = splitList(input.currentSituation);
  const skills = splitList(input.skillsToImprove);
  const level = Number(input.currentLevel || 1);
  const challenge = challengeContext(input.challengeLevel);
  const [className, subclass, faction] = chooseIdentity(goals, skills);
  const primaryGoal = goals[0] || "Life Upgrade";
  const primarySituation = current[0] || primaryGoal;
  const focusMinutes = minutesForLevel(level, input.availableHours);

  const storyArcs = (goals.length ? goals : [primaryGoal]).slice(0, 5).map((goal) => {
    const factionForArc = factionForGoal(goal);
    return {
      title: `${goal} Campaign`,
      goalKey: goalKey(goal),
      faction: factionForArc.name,
      description: `A campaign for measurable progress toward ${goal}, with quests that stay inside this objective.`
    };
  });

  const dailyQuests = storyArcs.slice(0, 3).map((arc, index) =>
    {
      const goal = arc.title.replace(" Campaign", "");
      const detail = detailForGoal(goal, current);
      return buildQuest({
        title: `${goal}: ${detail.action}`,
        description: `${focusMinutes} focused minutes. Proof: ${detail.proof}.`,
        type: "daily",
        difficulty: dailyDifficulty(level, index, input.challengeLevel),
        goal,
        level
      });
    }
  );

  dailyQuests.push(
    buildQuest({
      title: "Battle log: decide tomorrow's first move",
      description: `Write a short log: what happened, blockers, and the first concrete action for tomorrow. Suggested time: ${minutesForLevel(level, input.availableHours)} minutes.`,
      type: "daily",
      difficulty: "easy",
      goal: skills[0] || "Discipline",
      level
    })
  );

  const weeklyQuests = storyArcs.slice(0, 3).map((arc) =>
    {
      const goal = arc.title.replace(" Campaign", "");
      const detail = detailForGoal(goal, current);
      return buildQuest({
        title: `${goal}: ${detail.weekly}`,
        description: `End with visible proof. Suggested proof: ${detail.proof}.`,
        type: "weekly",
        difficulty: Number(input.challengeLevel) >= 3 ? "hard" : level >= 7 || Number(input.challengeLevel) === 2 ? "medium" : "easy",
        goal,
        level
      });
    }
  );

  const epicQuests = storyArcs.map((arc) =>
    buildQuest({
      title: `${arc.title.replace(" Campaign", "")}: campaign milestone`,
      description: "Complete a milestone big enough that the campaign progress clearly moves forward.",
      type: "epic",
      difficulty: "epic",
      goal: arc.title.replace(" Campaign", ""),
      level
    })
  );

  return {
    class: className,
    subclass,
    faction,
    factions: FACTION_LIBRARY,
    storyArcs,
    dailyQuests,
    weeklyQuests,
    epicQuests,
    boss: {
      name: primarySituation.toLowerCase().includes("exam") ? primarySituation : `${primaryGoal} Gatekeeper`,
      description: `A major encounter created from your current situation: ${primarySituation}.`,
      maxHp: 100,
      currentHp: 100,
      xpReward: 300
    }
  };
}

export async function generateLifeRpgPlan(input) {
  const level = Number(input.currentLevel || 1);
  try {
    const ollamaPlan = await askOllama(input);
    if (ollamaPlan) return normalizePlan(ollamaPlan, input, level);
  } catch {
    // Local AI is optional. The deterministic generator keeps the game usable offline.
  }

  return buildFallbackPlan(input);
}

export async function generateDailyQuests(input) {
  const level = Number(input.currentLevel || 1);
  const arcs = input.storyArcs?.length
    ? input.storyArcs
    : buildFallbackPlan(input).storyArcs;
  const focusMinutes = minutesForLevel(level, input.availableHours);
  const seed = input.generationSeed || new Date().toISOString();
  const timeLabel = hourLabelFromSeed(seed);

  const generated = arcs.slice(0, 4).map((arc, index) => {
    const goal = arc.title?.replace(" Campaign", "") || arc.goalKey || "Life Upgrade";
    const current = splitList(input.currentSituation);
    const detail = detailForGoal(goal, current);
    const difficulty = dailyDifficulty(level, index, input.challengeLevel);
    const titlePrefix = timeLabel ? `${timeLabel} — ` : "";
    const templates = [
      `${focusMinutes} minutes — ${detail.action}. Proof: ${detail.proof}.`,
      `Quick ${Math.max(10, Math.round(focusMinutes / 2))}-minute block: ${detail.action}. Evidence: ${detail.proof}.`,
      `${detail.action}. Deliverable: ${detail.proof}. Estimated time: ${focusMinutes} minutes.`,
      `Complete a short visible step: ${detail.action}. Show: ${detail.proof}. Time: ${focusMinutes} min.`
    ];
    const seedBase = Math.abs(String(seed + goal).split("").reduce((s, c) => s + c.charCodeAt(0), 0));
    const chosen = templates[seedBase % templates.length];

    return buildQuest({
      title: `${titlePrefix}${goal}: ${detail.action}`,
      description: `${chosen}`,
      type: "daily",
      difficulty,
      goal,
      level
    });
  });

  return filterUniqueQuests(generated, input.existingQuests || []);
}

function findQuestMatches(entry, quests) {
  const text = entry.toLowerCase();
  return quests
    .map((quest) => {
      const words = `${quest.title} ${quest.description}`.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 3);
      const score = words.reduce((total, word) => total + (text.includes(word) ? 1 : 0), 0);
      return { quest, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

function inferOutcome(entry) {
  const text = entry.toLowerCase();
  if (includesAny(text, ["delete", "remove", "cancelled", "canceled", "no longer relevant", "not needed anymore", "drop this"])) return "delete";
  if (includesAny(text, ["completed", "finished", "done", "solved", "shipped", "revised", "submitted"])) return "completed";
  if (includesAny(text, ["half", "partially", "some", "started", "did a little", "couldn't finish", "could not finish"])) return "partial";
  if (includesAny(text, ["failed", "missed", "did not", "didn't", "skipped", "wasted", "procrastinated"])) return "failed";
  return "partial";
}

async function askOllamaForLifeUpdate(input) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "llama3.1";
  const factionContext = FACTION_LIBRARY.map(({ name, focus, class: className, subclass }) => ({ name, focus, class: className, subclass }));
  const challenge = challengeContext(input.challengeLevel);
  const bodyPrompt = `Analyze this Life RPG update as strict JSON:
{
  "summary":"short",
  "questUpdates":[{"questId":1,"outcome":"completed|partial|failed|delete","note":"short"}],
  "addQuests":[{"title":"specific","description":"measurable proof","type":"daily","difficulty":"easy|medium|hard","skill":"Programming|Academics|Fitness|Communication|Discipline|Leadership","storyArcId":1,"faction":"string"}],
  "reward":"short free-time reward if earned",
  "consequence":"short safe physical exercise consequence if needed"
}
Use partial when some work happened. Use failed only when the user clearly avoided or missed the quest. Do not be harsh.
Use only these faction contexts when adding quests: ${JSON.stringify(factionContext)}
Challenge calibration for new quests: ${challenge.label} (${challenge.standard}). ${challenge.instruction}
Input: ${JSON.stringify(input)}`;

  const request = async () => {
    if (process.env.OLLAMA_ENABLED !== "true") return null;
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        prompt: bodyPrompt
      }),
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) return null;
    const data = await response.json();
    return data.response;
  };

  const raw = await request().catch(() => null);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  const geminiRaw = await askGemini(bodyPrompt);
  if (!geminiRaw) return null;

  try {
    return JSON.parse(geminiRaw);
  } catch {
    return null;
  }
}

export async function analyzeLifeUpdate(input) {
  try {
    const ollamaResult = await askOllamaForLifeUpdate(input);
    if (ollamaResult) return ollamaResult;
  } catch {
    // The local fallback is intentionally conservative.
  }

  const entry = input.entry || "";
  const activeQuests = input.activeQuests || [];
  const matches = findQuestMatches(entry, activeQuests);
  const outcome = inferOutcome(entry);
  const questUpdates = matches.slice(0, 2).map(({ quest }) => ({
    questId: quest.id,
    outcome,
    note: outcome === "completed" ? "Marked from life update." : outcome === "failed" ? "Missed or avoided in life update." : "Partial progress detected."
  }));

  const arcs = input.storyArcs || [];
  const goals = splitList(input.goals);
  const targetArc =
    arcs.find((arc) => entry.toLowerCase().includes(String(arc.title).replace(/ campaign$/i, "").toLowerCase())) ||
    arcs.find((arc) => entry.toLowerCase().includes(String(arc.goalKey || "").replaceAll("-", " "))) ||
    arcs[0];
  const goal = targetArc?.title?.replace(" Campaign", "") || goals[0] || "Life Upgrade";
  const detail = detailForGoal(goal, splitList(input.currentSituation));

  const addQuests = [];
  if (outcome === "partial") {
    addQuests.push({
      title: `${goal}: finish the remaining piece`,
      description: `Do the smallest unfinished part. Proof: ${detail.proof}.`,
      type: "daily",
      difficulty: "easy",
      skill: skillForGoal(goal),
      storyArcId: targetArc?.id,
      faction: targetArc?.faction || factionNameForGoal(goal)
    });
  } else if (outcome === "failed") {
    addQuests.push({
      title: `${goal}: recovery sprint`,
      description: "Do 10 focused minutes to restart momentum, then write the next tiny step.",
      type: "daily",
      difficulty: "easy",
      skill: "Discipline",
      storyArcId: targetArc?.id,
      faction: targetArc?.faction || factionNameForGoal(goal)
    });
  }

  return {
    summary: `Detected ${outcome} progress from your life update.`,
    questUpdates,
    addQuests,
    reward: outcome === "completed" ? "Unlocked 20 minutes guilt-free free time." : outcome === "partial" ? "Unlocked 10 minutes free time after the follow-up sprint." : "",
    consequence: outcome === "failed" ? "Penalty: 10 bodyweight squats or a 10-minute walk, then start the recovery sprint." : outcome === "delete" ? "Removed stale quest pressure from the board." : ""
  };
}

export { CHALLENGE_LEVELS, FACTION_ALIASES, FACTION_LIBRARY, goalKey };
