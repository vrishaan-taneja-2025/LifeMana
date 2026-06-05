import "dotenv/config";
import cors from "cors";
import express from "express";
import { all, calculateLevel, get, initializeDatabase, run, xpForDifficulty } from "./database/db.js";
import { FACTION_ALIASES, FACTION_LIBRARY, analyzeLifeUpdate, factionNameForGoal, generateDailyQuests, generateLifeRpgPlan, generateQuestDraft, goalKey } from "./services/questGenerator.js";

const app = express();
const port = process.env.PORT || 4000;
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: frontendOrigin, methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"], optionsSuccessStatus: 204 }));
app.options("*", cors({ origin: frontendOrigin, methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"] }));
app.use(express.json({ limit: "1mb" }));

function normalizeQuest(quest) {
  return {
    id: quest.id,
    title: quest.title,
    description: quest.description,
    type: quest.type,
    difficulty: quest.difficulty,
    xpReward: quest.xp_reward,
    skill: quest.skill,
    faction: quest.faction,
    generatedForDate: quest.generated_for_date,
    status: quest.status,
    storyArcId: quest.story_arc_id,
    bossId: quest.boss_id,
    completedAt: quest.completed_at
  };
}

function normalizeChallengeLevel(value) {
  const level = Number(value);
  if (level === 2 || level === 3) return level;
  return 1;
}

async function getState() {
  await backfillGameMetadata();
  await ensureTodayQuests();
  const profile = await get("SELECT * FROM profile WHERE id = 1");
  const character = await get("SELECT * FROM character WHERE id = 1");
  const skills = await all("SELECT * FROM skills ORDER BY name");
  const factions = await all("SELECT * FROM factions ORDER BY name");
  const storyArcs = await all("SELECT * FROM story_arcs ORDER BY id");
  const bosses = await all("SELECT * FROM boss_battles ORDER BY defeated ASC, id DESC");
  const quests = await all("SELECT * FROM quests ORDER BY status ASC, id DESC");
  const lifeUpdates = await all("SELECT * FROM life_updates ORDER BY id DESC LIMIT 8");

  return {
    hasProfile: Boolean(profile),
    profile: profile && {
      name: profile.name,
      goals: profile.goals,
      currentSituation: profile.current_situation,
      skillsToImprove: profile.skills_to_improve,
      availableHours: profile.available_hours,
      challengeLevel: normalizeChallengeLevel(profile.challenge_level)
    },
    character: character && {
      class: character.class_name,
      subclass: character.subclass,
      faction: character.faction,
      activeFaction: character.active_faction || character.faction,
      totalXp: character.total_xp,
      level: character.level
    },
    skills: skills.map((skill) => ({ name: skill.name, xp: skill.xp, level: skill.level })),
    factions: factions.map((faction) => ({
      name: faction.name,
      focus: faction.focus,
      class: faction.class_name,
      subclass: faction.subclass
    })),
    storyArcs: storyArcs.map((arc) => ({
      id: arc.id,
      title: arc.title,
      goalKey: arc.goal_key,
      faction: arc.faction,
      description: arc.description,
      progress: arc.progress,
      bossId: arc.boss_id
    })),
    bosses: bosses.map((boss) => ({
      id: boss.id,
      name: boss.name,
      description: boss.description,
      maxHp: boss.max_hp,
      currentHp: boss.current_hp,
      xpReward: boss.xp_reward,
      defeated: Boolean(boss.defeated)
    })),
    quests: quests.map(normalizeQuest)
    ,
    lifeUpdates: lifeUpdates.map((update) => ({
      id: update.id,
      entry: update.entry,
      summary: update.summary,
      reward: update.reward,
      consequence: update.consequence,
      createdAt: update.created_at
    }))
  };
}

async function backfillGameMetadata() {
  const character = await get("SELECT * FROM character WHERE id = 1");
  if (!character) return;

  for (const [oldName, newName] of Object.entries(FACTION_ALIASES)) {
    await run("UPDATE character SET faction = ? WHERE faction = ?", [newName, oldName]);
    await run("UPDATE character SET active_faction = ? WHERE active_faction = ?", [newName, oldName]);
    await run("UPDATE story_arcs SET faction = ? WHERE faction = ?", [newName, oldName]);
    await run("UPDATE quests SET faction = ? WHERE faction = ?", [newName, oldName]);
  }

  for (const faction of FACTION_LIBRARY) {
    await run(
      `INSERT INTO factions (name, focus, class_name, subclass)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(name) DO UPDATE SET focus = excluded.focus, class_name = excluded.class_name, subclass = excluded.subclass`,
      [faction.name, faction.focus, faction.class, faction.subclass]
    );
  }

  for (const oldName of Object.keys(FACTION_ALIASES)) {
    await run("DELETE FROM factions WHERE name = ?", [oldName]);
  }

  if (!character.active_faction) {
    await run("UPDATE character SET active_faction = ? WHERE id = 1", [character.faction]);
  }

  const arcs = await all("SELECT * FROM story_arcs");
  for (const arc of arcs) {
    const goal = arc.title.replace(/ campaign$/i, "");
    const derivedGoalKey = arc.goal_key || goalKey(goal);
    const derivedFaction = arc.faction || factionNameForGoal(goal);
    if (!arc.goal_key || !arc.faction) {
      await run("UPDATE story_arcs SET goal_key = ?, faction = ? WHERE id = ?", [derivedGoalKey, derivedFaction, arc.id]);
    }
  }

  const updatedArcs = await all("SELECT * FROM story_arcs");
  const quests = await all("SELECT * FROM quests");
  for (const quest of quests) {
    if (quest.faction && !quest.story_arc_id) continue;
    if (quest.faction && updatedArcs.some((arc) => arc.id === quest.story_arc_id)) continue;

    const matchingArc =
      updatedArcs.find((arc) => goalKey(quest.title).includes(arc.goal_key)) ||
      updatedArcs.find((arc) => quest.title.toLowerCase().includes(arc.title.replace(/ campaign$/i, "").toLowerCase())) ||
      updatedArcs.find((arc) => arc.id === quest.story_arc_id) ||
      null;
    const faction = quest.faction || matchingArc?.faction || character.active_faction || character.faction;
    const storyArcId = quest.story_arc_id || (!quest.faction ? matchingArc?.id : null) || null;
    await run("UPDATE quests SET faction = ?, story_arc_id = ? WHERE id = ?", [faction, storyArcId, quest.id]);
  }
}

async function resetGame() {
  await run("DELETE FROM life_updates");
  await run("DELETE FROM quests");
  await run("DELETE FROM story_arcs");
  await run("DELETE FROM boss_battles");
  await run("DELETE FROM skills");
  await run("DELETE FROM factions");
  await run("DELETE FROM character");
  await run("DELETE FROM profile");
}

async function insertQuest(quest, storyArcId, bossId, generatedForDate = null) {
  return run(
    `INSERT INTO quests (title, description, type, difficulty, xp_reward, skill, faction, generated_for_date, story_arc_id, boss_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      quest.title,
      quest.description,
      quest.type,
      quest.difficulty,
      quest.xpReward,
      quest.skill,
      quest.faction || null,
      generatedForDate,
      storyArcId,
      bossId
    ]
  );
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function recalculateArcProgress() {
  const arcs = await all("SELECT id FROM story_arcs");
  for (const arc of arcs) {
    const counts = await get(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
       FROM quests WHERE story_arc_id = ?`,
      [arc.id]
    );
    const progress = counts.total ? Math.round(((counts.completed || 0) / counts.total) * 100) : 0;
    await run("UPDATE story_arcs SET progress = ? WHERE id = ?", [progress, arc.id]);
  }
}

async function awardQuestProgress(quest, ratio = 1) {
  const character = await get("SELECT * FROM character WHERE id = 1");
  if (!character || !quest) return;

  const xp = Math.max(0, Math.round(quest.xp_reward * ratio));
  let totalXp = character.total_xp + xp;
  await run("UPDATE character SET total_xp = ?, level = ? WHERE id = 1", [totalXp, calculateLevel(totalXp)]);

  const skill = await get("SELECT * FROM skills WHERE name = ?", [quest.skill]);
  if (skill) {
    const skillXp = skill.xp + xp;
    await run("UPDATE skills SET xp = ?, level = ? WHERE name = ?", [skillXp, calculateLevel(skillXp), quest.skill]);
  }

  if (quest.boss_id && xp > 0) {
    const boss = await get("SELECT * FROM boss_battles WHERE id = ?", [quest.boss_id]);
    if (boss && !boss.defeated) {
      const damage = Math.max(5, Math.round(xp / 2));
      const currentHp = Math.max(0, boss.current_hp - damage);
      const defeated = currentHp === 0 ? 1 : 0;
      await run("UPDATE boss_battles SET current_hp = ?, defeated = ? WHERE id = ?", [currentHp, defeated, boss.id]);
      if (defeated) {
        totalXp += boss.xp_reward;
        await run("UPDATE character SET total_xp = ?, level = ? WHERE id = 1", [totalXp, calculateLevel(totalXp)]);
      }
    }
  }
}

async function ensureTodayQuests(force = false, targetFaction = null) {
  await backfillGameMetadata();
  const profile = await get("SELECT * FROM profile WHERE id = 1");
  const character = await get("SELECT * FROM character WHERE id = 1");
  if (!profile || !character) return;

  const date = todayKey();
  if (!force && !targetFaction && profile.last_daily_generation === date) return;
  if (force && targetFaction) {
    await run("DELETE FROM quests WHERE generated_for_date = ? AND type = 'daily' AND status = 'active' AND faction = ?", [date, targetFaction]);
  } else if (force) {
    await run("DELETE FROM quests WHERE generated_for_date = ? AND type = 'daily' AND status = 'active'", [date]);
  }

  const storyArcs = await all("SELECT * FROM story_arcs ORDER BY id");
  const faction = targetFaction || character.active_faction || character.faction;
  const factionDetails = faction ? await get("SELECT * FROM factions WHERE name = ?", [faction]) : null;
  const generationArcs = targetFaction ? storyArcs.filter((arc) => arc.faction === targetFaction) : storyArcs;
  const boss = await get("SELECT * FROM boss_battles WHERE defeated = 0 ORDER BY id DESC LIMIT 1");
  const existingToday = targetFaction
    ? await get("SELECT COUNT(*) as total FROM quests WHERE generated_for_date = ? AND type = 'daily' AND faction = ?", [date, targetFaction])
    : await get("SELECT COUNT(*) as total FROM quests WHERE generated_for_date = ? AND type = 'daily'", [date]);
  if (!force && existingToday.total > 0) {
    if (!targetFaction) {
      await run("UPDATE profile SET last_daily_generation = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [date]);
    }
    return;
  }

  const generationArcIds = generationArcs.map((arc) => arc.id).filter(Boolean);
  const existingQuests = generationArcIds.length
    ? await all(
        `SELECT title, description FROM quests WHERE story_arc_id IN (${generationArcIds.map(() => "?").join(",")})`,
        generationArcIds
      )
    : faction
    ? await all("SELECT title, description FROM quests WHERE faction = ?", [faction])
    : [];

  let quests = generationArcs.length
    ? await generateDailyQuests({
        goals: profile.goals,
        currentSituation: profile.current_situation,
        skillsToImprove: profile.skills_to_improve,
        availableHours: profile.available_hours,
        currentLevel: character.level,
        challengeLevel: normalizeChallengeLevel(profile.challenge_level),
        storyArcs: generationArcs.map((arc) => ({ title: arc.title, goalKey: arc.goal_key, faction: arc.faction })),
        existingQuests,
        date,
        generationSeed: new Date().toISOString()
      })
    : await Promise.all(
        ["foundation", "practice", "proof"].map((idea) =>
          generateQuestDraft({
            idea: `${factionDetails?.focus || faction} ${idea}`,
            type: "daily",
            difficulty: idea === "foundation" ? "medium" : "easy",
            faction,
            factionFocus: factionDetails?.focus,
            currentSituation: profile.current_situation,
            currentLevel: character.level,
            challengeLevel: normalizeChallengeLevel(profile.challenge_level),
            existingQuests,
            generationSeed: new Date().toISOString()
          })
        )
      );

  if (!quests || quests.length === 0) {
    const fallbackIdeas = ["start a new progress step", "practice a core skill", "create a visible proof item"];
    quests = await Promise.all(
      fallbackIdeas.slice(0, 3).map((idea, index) =>
        generateQuestDraft({
          idea: `${factionDetails?.focus || faction} ${idea}`,
          type: "daily",
          difficulty: index === 0 ? "medium" : "easy",
          faction,
          factionFocus: factionDetails?.focus,
          currentSituation: profile.current_situation,
          currentLevel: character.level,
          challengeLevel: normalizeChallengeLevel(profile.challenge_level),
          existingQuests,
          generationSeed: `${new Date().toISOString()}-${index}`
        })
      )
    );
  }

  quests = quests.slice(0, 3);

  for (const quest of quests) {
    const arc = generationArcs.find((item) => item.goal_key === quest.goalKey) || generationArcs.find((item) => item.faction === quest.faction) || null;
    await insertQuest(quest, arc?.id || null, boss?.id || arc?.boss_id || null, date);
  }

  const dailyCount = await get("SELECT COUNT(*) as total FROM quests WHERE generated_for_date = ? AND type = 'daily'", [date]);
  if (!dailyCount || Number(dailyCount.total) === 0) {
    const fallbackTasks = [
      {
        title: "Daily reboot: clarify your next step",
        description: "Spend 15 minutes choosing one small action and write down the proof of completion. Proof: a short note or checklist item.",
        difficulty: "easy",
        skill: "Discipline"
      },
      {
        title: "Daily progress boost: do one concrete step",
        description: "Complete a focused 15-minute effort on your current goal. Proof: a saved draft, commit message, or documented note.",
        difficulty: "easy",
        skill: "Discipline"
      },
      {
        title: "Daily accountability: capture what moved forward",
        description: "Make a visible improvement and record the outcome. Proof: a photo, note, or short summary of what changed.",
        difficulty: "easy",
        skill: "Discipline"
      }
    ];

    for (const fallback of fallbackTasks.slice(0, 3)) {
      await insertQuest(
        {
          title: fallback.title,
          description: fallback.description,
          type: "daily",
          difficulty: fallback.difficulty,
          skill: fallback.skill,
          faction: faction || character.active_faction || character.faction,
          xpReward: xpForDifficulty(fallback.difficulty, character.level)
        },
        null,
        boss?.id || null,
        date
      );
    }
  }

  if (force) {
    await run("UPDATE profile SET last_daily_generation = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [date]);
  } else if (!targetFaction) {
    await run("UPDATE profile SET last_daily_generation = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [date]);
  }
}

app.get("/api/health", (_request, response) => {
  response.json({ ok: true, app: "Life RPG" });
});

app.get("/api/state", async (_request, response, next) => {
  try {
    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.post("/api/generate-quests", async (request, response, next) => {
  try {
    response.json(await generateLifeRpgPlan(request.body));
  } catch (error) {
    next(error);
  }
});

app.post("/api/onboarding", async (request, response, next) => {
  try {
    const { name, goals, currentSituation, skillsToImprove, availableHours } = request.body;
    if (!name || !goals || !currentSituation) {
      return response.status(400).json({ message: "Name, goals, and current situation are required." });
    }

    const plan = await generateLifeRpgPlan(request.body);
    const challengeLevel = normalizeChallengeLevel(request.body.challengeLevel);
    await resetGame();
    await run(
      `INSERT INTO profile (id, name, goals, current_situation, skills_to_improve, available_hours, challenge_level)
       VALUES (1, ?, ?, ?, ?, ?, ?)`,
      [name, goals, currentSituation, skillsToImprove || "", Number(availableHours) || 1, challengeLevel]
    );
    await run(
      `INSERT INTO character (id, class_name, subclass, faction, active_faction, total_xp, level)
       VALUES (1, ?, ?, ?, ?, 0, 1)`,
      [plan.class, plan.subclass, plan.faction, plan.faction]
    );

    for (const faction of plan.factions || FACTION_LIBRARY) {
      await run(
        `INSERT INTO factions (name, focus, class_name, subclass)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(name) DO UPDATE SET focus = excluded.focus, class_name = excluded.class_name, subclass = excluded.subclass`,
        [faction.name, faction.focus, faction.class || faction.className, faction.subclass]
      );
    }

    for (const skill of ["Programming", "Academics", "Fitness", "Communication", "Discipline", "Leadership"]) {
      await run("INSERT INTO skills (name, xp, level) VALUES (?, 0, 1)", [skill]);
    }

    const bossResult = await run(
      `INSERT INTO boss_battles (name, description, max_hp, current_hp, xp_reward)
       VALUES (?, ?, ?, ?, ?)`,
      [plan.boss.name, plan.boss.description, plan.boss.maxHp, plan.boss.currentHp, plan.boss.xpReward]
    );

    const arcIds = [];
    const arcByGoal = new Map();
    for (const arc of plan.storyArcs) {
      const result = await run(
        "INSERT INTO story_arcs (title, goal_key, faction, description, progress, boss_id) VALUES (?, ?, ?, ?, 0, ?)",
        [arc.title, arc.goalKey, arc.faction, arc.description, bossResult.id]
      );
      arcIds.push(result.id);
      arcByGoal.set(arc.goalKey, result.id);
    }

    const allQuests = [...plan.dailyQuests, ...plan.weeklyQuests, ...plan.epicQuests];
    for (let index = 0; index < allQuests.length; index += 1) {
      const quest = allQuests[index];
      await insertQuest(quest, arcByGoal.get(quest.goalKey) || arcIds[0], bossResult.id, quest.type === "daily" ? todayKey() : null);
    }
    await run("UPDATE profile SET last_daily_generation = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [todayKey()]);

    response.status(201).json(await getState());
  } catch (error) {
    next(error);
  }
});

app.post("/api/quests", async (request, response, next) => {
  try {
    const { title, description = "", type = "daily", difficulty = "easy", skill = "Discipline", storyArcId, bossId, faction } = request.body;
    if (!title) return response.status(400).json({ message: "Quest title is required." });
    const character = await get("SELECT * FROM character WHERE id = 1");
    await insertQuest(
      { title, description, type, difficulty, skill, faction: faction || character?.active_faction, xpReward: xpForDifficulty(difficulty, character?.level || 1) },
      storyArcId || null,
      bossId || null,
      null
    );
    response.status(201).json(await getState());
  } catch (error) {
    next(error);
  }
});

app.post("/api/quests/draft", async (request, response, next) => {
  try {
    const profile = await get("SELECT * FROM profile WHERE id = 1");
    const character = await get("SELECT * FROM character WHERE id = 1");
    const arc = request.body.storyArcId ? await get("SELECT * FROM story_arcs WHERE id = ?", [request.body.storyArcId]) : null;
    const faction = request.body.faction || arc?.faction || character?.active_faction || character?.faction;
    const factionDetails = faction ? await get("SELECT * FROM factions WHERE name = ?", [faction]) : null;
    const storyArcs = await all("SELECT * FROM story_arcs ORDER BY id");
    const existingQuests = arc
      ? await all("SELECT title, description FROM quests WHERE story_arc_id = ?", [arc.id])
      : faction
      ? await all("SELECT title, description FROM quests WHERE faction = ?", [faction])
      : [];

    const draft = await generateQuestDraft({
      ...request.body,
      faction,
      factionFocus: factionDetails?.focus,
      arcTitle: arc?.title || request.body.arcTitle,
      currentSituation: profile?.current_situation,
      goals: profile?.goals,
      skillsToImprove: profile?.skills_to_improve,
      storyArcs: storyArcs.map((arcItem) => ({ id: arcItem.id, title: arcItem.title, goalKey: arcItem.goal_key, faction: arcItem.faction })),
      existingQuests,
      currentLevel: character?.level || 1,
      challengeLevel: request.body.challengeLevel || normalizeChallengeLevel(profile?.challenge_level),
      generationSeed: new Date().toISOString()
    });
    response.json(draft);
  } catch (error) {
    next(error);
  }
});

app.patch("/api/quests/:id", async (request, response, next) => {
  try {
    const quest = await get("SELECT * FROM quests WHERE id = ?", [request.params.id]);
    if (!quest) return response.status(404).json({ message: "Quest not found." });

    const character = await get("SELECT * FROM character WHERE id = 1");
    const title = request.body.title ?? quest.title;
    if (!title) return response.status(400).json({ message: "Quest title is required." });

    const difficulty = request.body.difficulty ?? quest.difficulty;
    const xpReward = difficulty === quest.difficulty ? quest.xp_reward : xpForDifficulty(difficulty, character?.level || 1);

    await run(
      `UPDATE quests
       SET title = ?, description = ?, type = ?, difficulty = ?, xp_reward = ?, skill = ?, faction = ?, story_arc_id = ?, boss_id = ?
       WHERE id = ?`,
      [
        title,
        request.body.description ?? quest.description,
        request.body.type ?? quest.type,
        difficulty,
        xpReward,
        request.body.skill ?? quest.skill,
        request.body.faction ?? quest.faction,
        request.body.storyArcId ?? quest.story_arc_id,
        request.body.bossId ?? quest.boss_id,
        quest.id
      ]
    );
    await recalculateArcProgress();
    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.delete("/api/quests/:id", async (request, response, next) => {
  try {
    const quest = await get("SELECT * FROM quests WHERE id = ?", [request.params.id]);
    if (!quest) return response.status(404).json({ message: "Quest not found." });
    await run("DELETE FROM quests WHERE id = ?", [quest.id]);
    await recalculateArcProgress();
    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.patch("/api/quests/:id/complete", async (request, response, next) => {
  try {
    const quest = await get("SELECT * FROM quests WHERE id = ?", [request.params.id]);
    if (!quest) return response.status(404).json({ message: "Quest not found." });
    if (quest.status === "completed") return response.json(await getState());

    await awardQuestProgress(quest, 1);
    await run("UPDATE quests SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?", [quest.id]);
    await recalculateArcProgress();

    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.post("/api/life-update", async (request, response, next) => {
  try {
    const { entry } = request.body;
    if (!entry) return response.status(400).json({ message: "Life update entry is required." });

    const profile = await get("SELECT * FROM profile WHERE id = 1");
    const character = await get("SELECT * FROM character WHERE id = 1");
    if (!profile || !character) return response.status(400).json({ message: "Create a character first." });

    const storyArcs = await all("SELECT * FROM story_arcs ORDER BY id");
    const activeQuests = await all("SELECT * FROM quests WHERE status IN ('active', 'partial') ORDER BY id DESC");
    const analysis = await analyzeLifeUpdate({
      entry,
      goals: profile.goals,
      currentSituation: profile.current_situation,
      skillsToImprove: profile.skills_to_improve,
      availableHours: profile.available_hours,
      currentLevel: character.level,
      challengeLevel: normalizeChallengeLevel(profile.challenge_level),
      storyArcs: storyArcs.map((arc) => ({ id: arc.id, title: arc.title, goalKey: arc.goal_key, faction: arc.faction })),
      activeQuests: activeQuests.map(normalizeQuest)
    });

    for (const update of analysis.questUpdates || []) {
      const quest = await get("SELECT * FROM quests WHERE id = ?", [update.questId]);
      if (!quest) continue;
      if (update.outcome === "delete") {
        await run("DELETE FROM quests WHERE id = ?", [quest.id]);
      } else if (update.outcome === "completed" && quest.status !== "completed") {
        await awardQuestProgress(quest, 1);
        await run("UPDATE quests SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?", [quest.id]);
      } else if (update.outcome === "partial" && quest.status !== "completed") {
        await awardQuestProgress(quest, 0.4);
        await run("UPDATE quests SET status = 'partial' WHERE id = ?", [quest.id]);
      } else if (update.outcome === "failed" && quest.status !== "completed") {
        await run("UPDATE quests SET status = 'failed' WHERE id = ?", [quest.id]);
      }
    }

    const activeBoss = await get("SELECT * FROM boss_battles WHERE defeated = 0 ORDER BY id DESC LIMIT 1");
    for (const quest of analysis.addQuests || []) {
      const arc = storyArcs.find((item) => item.id === quest.storyArcId) || storyArcs.find((item) => item.faction === quest.faction) || storyArcs[0];
      await insertQuest(
        {
          title: quest.title,
          description: quest.description,
          type: quest.type || "daily",
          difficulty: quest.difficulty || "easy",
          skill: quest.skill || "Discipline",
          faction: quest.faction || arc?.faction || character.active_faction,
          xpReward: xpForDifficulty(quest.difficulty || "easy", character.level)
        },
        arc?.id || null,
        activeBoss?.id || arc?.boss_id || null,
        null
      );
    }

    await run(
      "INSERT INTO life_updates (entry, summary, reward, consequence) VALUES (?, ?, ?, ?)",
      [entry, analysis.summary || "Life update processed.", analysis.reward || "", analysis.consequence || ""]
    );
    await recalculateArcProgress();

    response.json({ ...(await getState()), lifeUpdateResult: analysis });
  } catch (error) {
    next(error);
  }
});

app.post("/api/daily-quests/regenerate", async (request, response, next) => {
  try {
    const character = await get("SELECT * FROM character WHERE id = 1");
    const forceAll = String(request.query.all) === "true";
    await ensureTodayQuests(true, forceAll ? null : character?.active_faction || character?.faction || null);
    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.get("/api/daily-progress", async (_request, response, next) => {
  try {
    const today = todayKey();
    const quests = await all("SELECT * FROM quests WHERE generated_for_date = ? AND type = 'daily'", [today]);
    const counts = {
      total: quests.length,
      completed: quests.filter((quest) => quest.status === "completed").length,
      partial: quests.filter((quest) => quest.status === "partial").length,
      failed: quests.filter((quest) => quest.status === "failed").length,
      active: quests.filter((quest) => quest.status === "active").length
    };
    const progress = counts.total ? Math.round((counts.completed / counts.total) * 100) : 0;
    response.json({ today, counts, progress, quests: quests.map(normalizeQuest) });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/challenge-level", async (request, response, next) => {
  try {
    const challengeLevel = normalizeChallengeLevel(request.body.challengeLevel);
    const profile = await get("SELECT * FROM profile WHERE id = 1");
    if (!profile) return response.status(400).json({ message: "Create a character first." });
    await run("UPDATE profile SET challenge_level = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1", [challengeLevel]);
    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.patch("/api/faction", async (request, response, next) => {
  try {
    const { faction } = request.body;
    const exists = await get("SELECT * FROM factions WHERE name = ?", [faction]);
    if (!exists) return response.status(400).json({ message: "Unknown faction." });
    await run("UPDATE character SET active_faction = ? WHERE id = 1", [faction]);
    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.delete("/api/reset", async (_request, response, next) => {
  try {
    await resetGame();
    response.json(await getState());
  } catch (error) {
    next(error);
  }
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ message: "Life RPG encountered an error.", detail: error.message });
});

initializeDatabase().then(() => {
  app.listen(port, () => {
    console.log(`Life RPG API running on http://localhost:${port}`);
  });
});
