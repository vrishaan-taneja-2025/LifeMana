import {
  Activity,
  BookOpen,
  Check,
  Flame,
  GraduationCap,
  LayoutDashboard,
  ListPlus,
  Orbit,
  Pencil,
  RefreshCcw,
  Save,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  User,
  X,
  Zap
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useGame } from "./context/GameContext.jsx";

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "character", label: "Character", icon: User },
  { id: "quests", label: "Quests", icon: Swords },
  { id: "life", label: "Life", icon: BookOpen },
  { id: "arcs", label: "Arcs", icon: Orbit },
  { id: "settings", label: "Settings", icon: Settings }
];

const challengeLevels = [
  { value: 1, label: "Level 1", detail: "12th class" },
  { value: 2, label: "Level 2", detail: "UG" },
  { value: 3, label: "Level 3", detail: "PG" }
];

function levelProgress(totalXp = 0) {
  const level = Math.floor(Math.sqrt(totalXp / 100)) + 1;
  const currentLevelStart = Math.pow(level - 1, 2) * 100;
  const nextLevelStart = Math.pow(level, 2) * 100;
  return Math.min(100, Math.round(((totalXp - currentLevelStart) / (nextLevelStart - currentLevelStart)) * 100));
}

function cls(...values) {
  return values.filter(Boolean).join(" ");
}

function ProgressBar({ value, color = "mint" }) {
  return (
    <div className="progress-track h-2.5 rounded-full">
      <div
        className={cls("h-full rounded-full", color === "coral" ? "bg-coral" : "progress-fill")}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent = "text-mint" }) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center gap-3">
        <span className={cls("grid h-12 w-12 place-items-center rounded-xl bg-white/5", accent)}>
          <Icon size={22} />
        </span>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
          <p className="mt-0.5 text-lg font-semibold text-white">{value}</p>
        </div>
      </div>
    </div>
  );
}

function FactionControl() {
  const { state, switchFaction } = useGame();
  const activeFaction = state.character.activeFaction || state.character.faction;

  return (
    <div className="glass rounded-lg p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">Active Faction</p>
          <p className="font-semibold text-white">{activeFaction}</p>
        </div>
        <Shield className="text-amber" size={20} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {state.factions.map((faction) => (
          <button
            key={faction.name}
            className={cls(
              "grid max-w-56 shrink-0 gap-1 rounded-md border px-3 py-2 text-left text-sm transition",
              activeFaction === faction.name ? "border-mint bg-mint text-ink" : "border-line bg-white/[0.03] text-slate-300 hover:border-mint"
            )}
            onClick={() => switchFaction(faction.name)}
            title={faction.focus}
          >
            <span className="font-medium">{faction.name}</span>
            <span className={cls("text-xs leading-4", activeFaction === faction.name ? "text-ink/70" : "text-slate-500")}>{faction.focus}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ChallengeControl() {
  const { state, updateChallengeLevel } = useGame();
  const activeLevel = Number(state.profile.challengeLevel || 1);

  return (
    <div className="glass rounded-lg p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">Challenge Standard</p>
          <p className="font-semibold text-white">{challengeLevels.find((level) => level.value === activeLevel)?.detail || "12th class"} equivalent</p>
        </div>
        <GraduationCap className="text-sky" size={20} />
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {challengeLevels.map((level) => (
          <button
            key={level.value}
            className={cls(
              "rounded-md border px-3 py-2 text-left transition",
              activeLevel === level.value ? "border-sky bg-sky text-ink" : "border-line bg-white/[0.03] text-slate-300 hover:border-sky"
            )}
            onClick={() => updateChallengeLevel(level.value)}
            title={`${level.label}: ${level.detail} equivalent`}
          >
            <span className="block text-sm font-semibold">{level.label}</span>
            <span className={cls("block text-xs", activeLevel === level.value ? "text-ink/70" : "text-slate-500")}>{level.detail} equivalent</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Onboarding() {
  const { onboard, error } = useGame();
  const [form, setForm] = useState({
    name: "",
    goals: "Placement\nGATE\nLearn React",
    currentSituation: "CN exam in 5 days\nRedis project",
    skillsToImprove: "Programming\nCommunication",
    availableHours: 2,
    challengeLevel: 1
  });
  const [saving, setSaving] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onboard(form);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-full flex-col justify-center gap-8 px-4 py-8 lg:flex-row lg:items-center">
      <section className="grid w-full gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="flex flex-col justify-center">
          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-mint/30 bg-mint/10 px-3 py-1 text-sm text-mint">
            <Zap size={15} /> MVP Campaign Setup
          </div>
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl">Life RPG</h1>
          <p className="mt-4 max-w-md text-base leading-7 text-slate-300">
            Convert real goals into a playable progression system with classes, quests, story arcs, skills, and bosses.
          </p>
        </div>

        <form onSubmit={submit} className="glass rounded-lg p-5 sm:p-6">
          <div className="grid gap-4">
            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-200">Name</span>
              <input
                className="rounded-md border border-line bg-ink/60 px-3 py-3 text-white outline-none focus:border-mint"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Your player name"
                required
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-200">Challenge standard</span>
              <select
                className="rounded-md border border-line bg-ink/60 px-3 py-3 text-white outline-none focus:border-mint"
                value={form.challengeLevel}
                onChange={(event) => update("challengeLevel", Number(event.target.value))}
              >
                {challengeLevels.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label} - {level.detail} equivalent
                  </option>
                ))}
              </select>
            </label>
            <FieldArea label="Long-term goals" value={form.goals} onChange={(value) => update("goals", value)} />
            <FieldArea
              label="Current responsibilities, projects, exams, events"
              value={form.currentSituation}
              onChange={(value) => update("currentSituation", value)}
            />
            <FieldArea label="Skills to improve" value={form.skillsToImprove} onChange={(value) => update("skillsToImprove", value)} />
            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-200">Available study/work hours per day</span>
              <input
                type="number"
                min="0.5"
                step="0.5"
                className="rounded-md border border-line bg-ink/60 px-3 py-3 text-white outline-none focus:border-mint"
                value={form.availableHours}
                onChange={(event) => update("availableHours", event.target.value)}
              />
            </label>
            {error && <p className="rounded-md border border-coral/40 bg-coral/10 p-3 text-sm text-coral">{error}</p>}
            <button
              className="inline-flex items-center justify-center gap-2 rounded-md bg-mint px-4 py-3 font-semibold text-ink transition hover:bg-mint/90 disabled:opacity-60"
              disabled={saving}
            >
              <Flame size={18} /> {saving ? "Generating..." : "Create Character"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

function FieldArea({ label, value, onChange }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <textarea
        className="min-h-24 rounded-md border border-line bg-ink/60 px-3 py-3 text-white outline-none focus:border-mint"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Shell({ page, setPage, children }) {
  return (
    <div className="min-h-screen pb-24 text-slate-100 lg:pb-0">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-line bg-ink/88 px-4 py-5 backdrop-blur lg:block">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-md bg-mint text-ink">
            <Shield size={21} />
          </div>
          <div>
            <p className="font-bold text-white">Life RPG</p>
            <p className="text-xs text-slate-400">Real-life campaign</p>
          </div>
        </div>
        <nav className="grid gap-2">
          {navItems.map((item) => (
            <NavButton key={item.id} item={item} active={page === item.id} onClick={() => setPage(item.id)} />
          ))}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <div className="mx-auto w-full max-w-full px-4 py-5 sm:px-6 lg:px-8">{children}</div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 gap-2 sm:grid-cols-6 border-t border-line bg-ink/95 px-2 py-3 backdrop-blur lg:hidden bottom-navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={cls(
              "grid min-h-[3.75rem] place-items-center rounded-2xl px-2 text-xs leading-tight",
              page === item.id ? "bg-mint/15 text-mint" : "text-slate-300 hover:bg-white/5"
            )}
            onClick={() => setPage(item.id)}
            title={item.label}
          >
            <item.icon size={20} />
            <span className="mt-1">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function NavButton({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      className={cls(
        "flex items-center gap-3 rounded-md px-3 py-3 text-left text-sm transition",
        active ? "bg-mint/12 text-mint" : "text-slate-300 hover:bg-white/5 hover:text-white"
      )}
      onClick={onClick}
    >
      <Icon size={18} /> {item.label}
    </button>
  );
}

function Dashboard({ setPage }) {
  const { state, completeQuest, regenerateDailyQuests, refresh } = useGame();
  const activeBoss = state.bosses.find((boss) => !boss.defeated) || state.bosses[0];
  const activeFaction = state.character.activeFaction || state.character.faction;
  const todayDate = new Date().toISOString().slice(0, 10);
  const todayQuests = state.quests.filter((quest) => quest.status !== "completed" && quest.faction === activeFaction).slice(0, 5);
  const todayDailyQuests = state.quests.filter((quest) => quest.generatedForDate === todayDate && quest.type === "daily");
  const completedToday = todayDailyQuests.filter((quest) => quest.status === "completed").length;
  const partialToday = todayDailyQuests.filter((quest) => quest.status === "partial").length;
  const failedToday = todayDailyQuests.filter((quest) => quest.status === "failed").length;
  const activeToday = todayDailyQuests.filter((quest) => quest.status === "active").length;
  const todayProgress = todayDailyQuests.length ? Math.round((completedToday / todayDailyQuests.length) * 100) : 0;
  const currentArc = state.storyArcs.find((arc) => arc.faction === activeFaction) || state.storyArcs[0];
  const xpProgress = levelProgress(state.character.totalXp);

  return (
    <div className="grid gap-5">
      <Header title={`Welcome, ${state.profile.name}`} subtitle="Your real-world campaign is active." />
      <section className="grid gap-4 md:grid-cols-3">
        <StatCard icon={Trophy} label="Level" value={state.character.level} />
        <StatCard icon={Zap} label="Total XP" value={state.character.totalXp} accent="text-sky" />
        <StatCard icon={Shield} label="Faction" value={activeFaction} accent="text-amber" />
      </section>
      <FactionControl />

      <section className="glass rounded-lg p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-400">Character</p>
            <h2 className="text-2xl font-bold text-white">
              {state.character.class} / {state.character.subclass}
            </h2>
          </div>
          <span className="rounded-md bg-white/5 px-3 py-2 text-sm text-mint">{xpProgress}% to next level</span>
        </div>
        <ProgressBar value={xpProgress} />
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="glass rounded-lg p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Current Story Arc</p>
              <h3 className="text-xl font-semibold text-white">{currentArc?.title || "No arc active"}</h3>
            </div>
            <button className="rounded-md bg-white/5 p-2 text-slate-200 hover:bg-white/10" onClick={() => setPage("arcs")} title="Open arcs">
              <Orbit size={19} />
            </button>
          </div>
          <p className="mb-4 text-sm leading-6 text-slate-300">{currentArc?.description}</p>
          <ProgressBar value={currentArc?.progress || 0} />
        </div>

        <BossCard boss={activeBoss} />
      </section>

      <section className="glass rounded-lg p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-white">Today's Quests</h3>
            <p className="text-sm text-slate-400">Track daily progress, refresh your quest list, and see performance for today.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="rounded-md bg-white/5 p-2 text-slate-200 hover:bg-white/10" onClick={regenerateDailyQuests} title="Regenerate daily quests">
              <Zap size={19} />
            </button>
            <button className="rounded-md bg-white/5 p-2 text-slate-200 hover:bg-white/10" onClick={refresh} title="Refresh progress">
              <RefreshCcw size={19} />
            </button>
            <button className="rounded-md bg-mint p-2 text-ink hover:bg-mint/90" onClick={() => setPage("quests")} title="Quick add quest">
              <ListPlus size={19} />
            </button>
          </div>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={Check} label="Completed" value={`${completedToday}`} />
          <StatCard icon={Pencil} label="In Progress" value={`${activeToday}`} accent="text-sky" />
          <StatCard icon={Activity} label="Partial" value={`${partialToday}`} accent="text-amber" />
          <StatCard icon={X} label="Failed" value={`${failedToday}`} accent="text-coral" />
        </div>

        <div className="mb-4 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm uppercase tracking-wide text-slate-400">Daily Progress</p>
              <p className="text-lg font-semibold text-white">{todayProgress}% complete</p>
            </div>
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs uppercase tracking-wide text-slate-300">
              {todayDailyQuests.length} quest{todayDailyQuests.length === 1 ? "" : "s"} today
            </span>
          </div>
          <ProgressBar value={todayProgress} />
        </div>

        <div className="grid gap-3">
          {todayQuests.length ? (
            todayQuests.map((quest) => <QuestRow key={quest.id} quest={quest} onComplete={() => completeQuest(quest.id)} />)
          ) : (
            <p className="text-slate-400">No active quests in this faction. Switch factions or add a quest.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function BossCard({ boss }) {
  if (!boss) return null;
  const hp = Math.round((boss.currentHp / boss.maxHp) * 100);
  return (
    <div className="glass rounded-lg border-coral/30 p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-md bg-coral/12 text-coral">
          <Swords size={22} />
        </span>
        <div>
          <p className="text-sm text-slate-400">Active Boss Battle</p>
          <h3 className="text-xl font-semibold text-white">{boss.name}</h3>
        </div>
      </div>
      <p className="mb-4 text-sm leading-6 text-slate-300">{boss.description}</p>
      <div className="mb-2 flex justify-between text-sm">
        <span className="text-slate-400">HP</span>
        <span className={boss.defeated ? "text-mint" : "text-coral"}>{boss.defeated ? "Defeated" : `${boss.currentHp}/${boss.maxHp}`}</span>
      </div>
      <ProgressBar value={hp} color="coral" />
    </div>
  );
}

function QuestRow({ quest, onComplete, onEdit, onDelete }) {
  const statusTone = quest.status === "completed" ? "mint" : quest.status === "failed" ? "coral" : quest.status === "partial" ? "amber" : "sky";
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white/[0.03] p-4 sm:flex-row sm:items-center">
      <button
        className={cls(
          "grid h-12 w-12 shrink-0 place-items-center rounded-2xl border",
          quest.status === "completed" ? "border-mint bg-mint text-ink" : "border-line bg-ink/50 text-slate-300 hover:border-mint"
        )}
        onClick={onComplete}
        disabled={quest.status === "completed"}
        title="Complete quest"
      >
        <Check size={20} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-white break-words">{quest.title}</p>
          <Badge>{quest.type}</Badge>
          <Badge tone="amber">{quest.difficulty}</Badge>
          {quest.status !== "active" && <Badge tone={statusTone}>{quest.status}</Badge>}
        </div>
        <p className="mt-1 text-sm text-slate-300">{quest.description}</p>
      </div>
      <div className="w-full text-sm sm:w-auto sm:text-right">
        <p className="font-semibold text-mint">+{quest.xpReward} XP</p>
        <p className="text-slate-300">{quest.skill}</p>
        <p className="text-slate-400">{quest.faction}</p>
      </div>
      {(onEdit || onDelete) && (
        <div className="flex shrink-0 gap-2">
          {onEdit && (
            <button className="rounded-2xl bg-white/5 p-3 text-slate-200 hover:bg-white/10" onClick={onEdit} title="Edit quest">
              <Pencil size={18} />
            </button>
          )}
          {onDelete && (
            <button className="rounded-2xl bg-coral/10 p-3 text-coral hover:bg-coral/15" onClick={onDelete} title="Delete quest">
              <Trash2 size={18} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Badge({ children, tone = "sky" }) {
  return (
    <span
      className={cls(
        "rounded px-2 py-0.5 text-xs",
        tone === "amber" && "bg-amber/12 text-amber",
        tone === "coral" && "bg-coral/12 text-coral",
        tone === "mint" && "bg-mint/12 text-mint",
        tone === "sky" && "bg-sky/12 text-sky"
      )}
    >
      {children}
    </span>
  );
}

function Header({ title, subtitle }) {
  return (
    <header className="py-2">
      <p className="text-sm text-mint">Life RPG</p>
      <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">{title}</h1>
      <p className="mt-2 text-slate-400">{subtitle}</p>
    </header>
  );
}

function CharacterPage() {
  const { state } = useGame();
  const activeFaction = state.character.activeFaction || state.character.faction;
  return (
    <div className="grid gap-5">
      <Header title="Character" subtitle="Class identity, faction, XP, and RPG stats." />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={User} label="Class" value={state.character.class} />
        <StatCard icon={Shield} label="Subclass" value={state.character.subclass} accent="text-sky" />
        <StatCard icon={Flame} label="Faction" value={activeFaction} accent="text-amber" />
        <StatCard icon={Trophy} label="Level" value={state.character.level} />
      </section>
      <FactionControl />
      <section className="glass rounded-lg p-5">
        <h2 className="mb-4 text-xl font-semibold text-white">Skill Stats</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {state.skills.map((skill) => (
            <div key={skill.name} className="rounded-lg border border-line bg-white/[0.03] p-4">
              <div className="mb-2 flex justify-between">
                <span className="font-medium text-white">{skill.name}</span>
                <span className="text-mint">Lv {skill.level}</span>
              </div>
              <ProgressBar value={levelProgress(skill.xp)} />
              <p className="mt-2 text-sm text-slate-500">{skill.xp} XP</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function QuestsPage() {
  const { state, completeQuest, addQuest, draftQuest, updateQuest, deleteQuest, regenerateDailyQuests } = useGame();
  const activeFaction = state.character.activeFaction || state.character.faction;
  const activeFactionArcs = state.storyArcs.filter((arc) => arc.faction === activeFaction);
  const firstArc = activeFactionArcs[0];
  const emptyForm = {
    title: "",
    description: "",
    difficulty: "easy",
    type: "daily",
    skill: "Discipline",
    storyArcId: "",
    idea: ""
  };
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [drafting, setDrafting] = useState(false);
  const activeBoss = state.bosses.find((boss) => !boss.defeated);

  useEffect(() => {
    if (editingId) return;
    setForm((current) => {
      const selectedIsInActiveFaction = activeFactionArcs.some((arc) => String(arc.id) === String(current.storyArcId));
      return selectedIsInActiveFaction || !current.storyArcId ? current : { ...current, storyArcId: "" };
    });
  }, [activeFaction, editingId, activeFactionArcs]);

  function selectedArc() {
    if (!form.storyArcId) return null;
    return state.storyArcs.find((arc) => String(arc.id) === String(form.storyArcId)) || null;
  }

  async function submit(event) {
    event.preventDefault();
    const chosenArc = selectedArc();
    const payload = {
      title: form.title,
      description: form.description,
      type: form.type,
      difficulty: form.difficulty,
      skill: form.skill,
      faction: chosenArc?.faction || activeFaction,
      bossId: activeBoss?.id,
      storyArcId: chosenArc?.id || null
    };
    if (editingId) {
      await updateQuest(editingId, payload);
    } else {
      await addQuest(payload);
    }
    setEditingId(null);
    setForm({ ...emptyForm, storyArcId: chosenArc?.id || "" });
  }

  function editQuest(quest) {
    setEditingId(quest.id);
    setForm({
      title: quest.title,
      description: quest.description,
      difficulty: quest.difficulty,
      type: quest.type,
      skill: quest.skill,
      storyArcId: quest.storyArcId || "",
      idea: ""
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ ...emptyForm, storyArcId: "" });
  }

  async function fillWithAi() {
    setDrafting(true);
    try {
      const chosenArc = selectedArc();
      const draft = await draftQuest({
        idea: form.idea || form.title,
        type: form.type,
        difficulty: form.difficulty,
        skill: form.skill,
        faction: chosenArc?.faction || activeFaction,
        storyArcId: chosenArc?.id || null,
        goals: state.profile.goals,
        currentSituation: state.profile.currentSituation,
        skillsToImprove: state.profile.skillsToImprove,
        currentLevel: state.character.level,
        challengeLevel: state.profile.challengeLevel
      });
      setForm((current) => ({
        ...current,
        title: draft.title || current.title,
        description: draft.description || current.description,
        type: draft.type || current.type,
        difficulty: draft.difficulty || current.difficulty,
        skill: draft.skill || current.skill
      }));
    } finally {
      setDrafting(false);
    }
  }

  const grouped = useMemo(
    () => ({
      active: state.quests.filter((quest) => quest.status !== "completed" && quest.faction === activeFaction),
      completed: state.quests.filter((quest) => quest.status === "completed" && quest.faction === activeFaction)
    }),
    [state.quests, activeFaction]
  );

  return (
    <div className="grid gap-5">
      <Header title="Quests" subtitle="Complete real actions to gain XP and damage bosses." />
      <FactionControl />
      <form onSubmit={submit} className="glass grid gap-3 rounded-lg p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1fr_auto_auto_auto]">
          <input
            className="rounded-md border border-line bg-ink/60 px-3 py-3 text-white outline-none focus:border-mint"
            value={form.idea}
            onChange={(event) => setForm((current) => ({ ...current, idea: event.target.value }))}
            placeholder="Quest idea for AI"
          />
          <input
            className="rounded-md border border-line bg-ink/60 px-3 py-3 text-white outline-none focus:border-mint"
            value={form.title}
            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
            placeholder="Quest title"
            required
          />
          <select className="rounded-md border border-line bg-ink/60 px-3 py-3" value={form.type} onChange={(event) => setForm((c) => ({ ...c, type: event.target.value }))}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="epic">Epic</option>
          </select>
          <select className="rounded-md border border-line bg-ink/60 px-3 py-3" value={form.difficulty} onChange={(event) => setForm((c) => ({ ...c, difficulty: event.target.value }))}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
            <option value="epic">Epic</option>
          </select>
          <select className="rounded-md border border-line bg-ink/60 px-3 py-3" value={form.skill} onChange={(event) => setForm((c) => ({ ...c, skill: event.target.value }))}>
            {state.skills.map((skill) => (
              <option key={skill.name} value={skill.name}>
                {skill.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1fr_auto_auto]">
          <textarea
            className="min-h-24 rounded-md border border-line bg-ink/60 px-3 py-3 text-white outline-none focus:border-mint lg:col-span-2"
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            placeholder="Quest description and proof"
          />
          <select className="rounded-md border border-line bg-ink/60 px-3 py-3" value={form.storyArcId || ""} onChange={(event) => setForm((c) => ({ ...c, storyArcId: event.target.value }))}>
            <option value="">Faction mission</option>
            {activeFactionArcs.map((arc) => (
              <option key={arc.id} value={arc.id}>
                {arc.title}
              </option>
            ))}
          </select>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-line bg-white/[0.03] px-4 py-3 font-semibold text-slate-200 hover:border-mint disabled:opacity-60 sm:w-auto" onClick={fillWithAi} disabled={drafting}>
              <Sparkles size={18} /> {drafting ? "Writing" : "AI"}
            </button>
            <button className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-mint px-4 py-3 font-semibold text-ink sm:w-auto">
              {editingId ? <Save size={18} /> : <ListPlus size={18} />} {editingId ? "Save" : "Add"}
            </button>
            {editingId && (
              <button type="button" className="h-11 w-full rounded-md bg-white/5 p-3 text-slate-200 hover:bg-white/10 sm:w-auto" onClick={cancelEdit} title="Cancel edit">
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      </form>
      <button className="w-full rounded-md border border-line bg-white/[0.03] px-4 py-3 text-sm font-semibold text-slate-200 hover:border-mint sm:w-fit" onClick={regenerateDailyQuests}>
        Regenerate Today's Quests
      </button>
      <QuestList title="Active Faction Quests" quests={grouped.active} completeQuest={completeQuest} editQuest={editQuest} deleteQuest={deleteQuest} />
      <QuestList title="Completed Faction Quests" quests={grouped.completed} completeQuest={completeQuest} editQuest={editQuest} deleteQuest={deleteQuest} />
    </div>
  );
}

function LifeUpdatePage() {
  const { state, submitLifeUpdate, updateChallengeLevel } = useGame();
  const [entry, setEntry] = useState("");
  const [saving, setSaving] = useState(false);
  const latest = state.lifeUpdateResult || state.lifeUpdates?.[0];

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await submitLifeUpdate(entry);
      setEntry("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5">
      <Header title="Life Update" subtitle="Tell the game what happened; it will adjust quests, XP, rewards, and consequences." />
      <section className="glass rounded-lg p-5">
        <details className="group rounded-2xl border border-line bg-white/[0.03] p-4 transition hover:border-mint">
          <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-white outline-none">
            <span>Difficulty standard</span>
            <span className="rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-xs text-slate-200 transition group-open:bg-mint/10">Toggle</span>
          </summary>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {challengeLevels.map((level) => (
              <button
                key={level.value}
                type="button"
                className={cls(
                  "rounded-lg border px-3 py-3 text-left text-sm transition",
                  state.profile.challengeLevel === level.value ? "border-mint bg-mint text-ink" : "border-line bg-white/[0.03] text-slate-300 hover:border-mint"
                )}
                onClick={() => updateChallengeLevel(level.value)}
              >
                <span className="font-semibold">{level.label}</span>
                <p className="mt-1 text-xs text-slate-400">{level.detail} equivalent</p>
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-400">
            This standard helps the AI understand whether your daily quests should feel closer to 12th class, UG, or PG effort.
          </p>
        </details>
        <form onSubmit={submit} className="mt-4 grid gap-4">
          <label className="grid gap-2">
            <span className="text-sm font-medium text-slate-200">What happened today?</span>
            <textarea
              className="min-h-40 rounded-md border border-line bg-ink/60 px-3 py-3 text-white outline-none focus:border-mint"
              value={entry}
              onChange={(event) => setEntry(event.target.value)}
              placeholder="Example: I revised CN subnetting for 25 minutes but did not finish the aptitude set. I also fixed part of the Redis SET command."
              required
            />
          </label>
          <button className="inline-flex w-fit items-center justify-center gap-2 rounded-md bg-mint px-4 py-3 font-semibold text-ink disabled:opacity-60" disabled={saving}>
            <BookOpen size={18} /> {saving ? "Updating..." : "Process Life Update"}
          </button>
        </form>
      </section>

      {latest && (
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="glass rounded-lg p-5 lg:col-span-3">
            <p className="text-xs uppercase tracking-wide text-slate-400">Latest Result</p>
            <h2 className="mt-1 text-xl font-semibold text-white">{latest.summary}</h2>
          </div>
          {latest.reward && (
            <div className="glass rounded-lg border-mint/30 p-5">
              <p className="text-xs uppercase tracking-wide text-mint">Reward</p>
              <p className="mt-2 text-slate-200">{latest.reward}</p>
            </div>
          )}
          {latest.consequence && (
            <div className="glass rounded-lg border-coral/30 p-5">
              <p className="text-xs uppercase tracking-wide text-coral">Consequence</p>
              <p className="mt-2 text-slate-200">{latest.consequence}</p>
            </div>
          )}
          {state.lifeUpdateResult?.questUpdates?.length > 0 && (
            <div className="glass rounded-lg p-5">
              <p className="text-xs uppercase tracking-wide text-sky">Quest Changes</p>
              <div className="mt-3 grid gap-2">
                {state.lifeUpdateResult.questUpdates.map((update) => (
                  <div key={`${update.questId}-${update.outcome}`} className="rounded-md bg-white/[0.03] px-3 py-2 text-sm text-slate-300">
                    Quest #{update.questId}: {update.outcome}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="glass rounded-lg p-5">
        <h2 className="mb-4 text-xl font-semibold text-white">Recent Updates</h2>
        <div className="grid gap-3">
          {state.lifeUpdates?.length ? (
            state.lifeUpdates.map((update) => (
              <article key={update.id} className="rounded-lg border border-line bg-white/[0.03] p-4">
                <p className="text-sm text-slate-400">{new Date(update.createdAt).toLocaleString()}</p>
                <p className="mt-2 text-white">{update.summary}</p>
                {update.reward && <p className="mt-2 text-sm text-mint">{update.reward}</p>}
                {update.consequence && <p className="mt-1 text-sm text-coral">{update.consequence}</p>}
              </article>
            ))
          ) : (
            <p className="text-slate-400">No life updates yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function QuestList({ title, quests, completeQuest, editQuest, deleteQuest }) {
  return (
    <section className="glass rounded-lg p-5">
      <h2 className="mb-4 text-xl font-semibold text-white">{title}</h2>
      <div className="grid gap-3">
        {quests.length ? (
          quests.map((quest) => (
            <QuestRow
              key={quest.id}
              quest={quest}
              onComplete={() => completeQuest(quest.id)}
              onEdit={() => editQuest?.(quest)}
              onDelete={() => deleteQuest?.(quest.id)}
            />
          ))
        ) : (
          <p className="text-slate-400">No quests here.</p>
        )}
      </div>
    </section>
  );
}

function ArcsPage() {
  const { state } = useGame();
  const activeFaction = state.character.activeFaction || state.character.faction;
  return (
    <div className="grid gap-5">
      <Header title="Story Arcs" subtitle="Major life objectives treated as campaigns." />
      <FactionControl />
      <div className="grid gap-4 md:grid-cols-2">
        {state.storyArcs.filter((arc) => arc.faction === activeFaction).map((arc) => {
          const related = state.quests.filter((quest) => quest.storyArcId === arc.id);
          return (
            <article key={arc.id} className="glass rounded-lg p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white">{arc.title}</h2>
                <span className="text-mint">{arc.progress}%</span>
              </div>
              <p className="mb-4 text-sm leading-6 text-slate-300">{arc.description}</p>
              <p className="mb-4 text-sm text-amber">{arc.faction}</p>
              <ProgressBar value={arc.progress} />
              <div className="mt-4 grid gap-2">
                {related.slice(0, 4).map((quest) => (
                  <div key={quest.id} className="flex justify-between rounded-md bg-white/[0.03] px-3 py-2 text-sm">
                    <span className="text-slate-300">{quest.title}</span>
                    <span className={quest.status === "completed" ? "text-mint" : "text-slate-500"}>{quest.status}</span>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function SettingsPage() {
  const { state, reset } = useGame();
  return (
    <div className="grid gap-5">
      <Header title="Settings" subtitle="Profile data and campaign controls." />
      <section className="glass rounded-lg p-5">
        <h2 className="mb-4 text-xl font-semibold text-white">Onboarding Inputs</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Info label="Goals" value={state.profile.goals} />
          <Info label="Current Situation" value={state.profile.currentSituation} />
          <Info label="Skills" value={state.profile.skillsToImprove} />
          <Info label="Hours / Day" value={state.profile.availableHours} />
        </div>
      </section>
      <section className="glass rounded-lg p-5">
        <h2 className="mb-2 text-xl font-semibold text-white">Reset Campaign</h2>
        <p className="mb-4 text-sm text-slate-400">Clears the current character, quests, boss, stats, and story arcs.</p>
        <button className="rounded-md border border-coral/50 bg-coral/10 px-4 py-3 font-semibold text-coral hover:bg-coral/15" onClick={reset}>
          Reset Life RPG
        </button>
      </section>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-white/[0.03] p-4">
      <p className="mb-1 text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="whitespace-pre-wrap text-slate-200">{value}</p>
    </div>
  );
}

export default function App() {
  const { state, loading, error } = useGame();
  const [page, setPage] = useState("dashboard");

  if (loading && !state) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <div className="glass rounded-lg p-6 text-center">
          <Activity className="mx-auto mb-3 animate-pulse text-mint" />
          <p className="text-slate-300">Loading campaign...</p>
        </div>
      </main>
    );
  }

  if (!state?.hasProfile) return <Onboarding />;

  const pages = {
    dashboard: <Dashboard setPage={setPage} />,
    character: <CharacterPage />,
    quests: <QuestsPage />,
    life: <LifeUpdatePage />,
    arcs: <ArcsPage />,
    settings: <SettingsPage />
  };

  return (
    <Shell page={page} setPage={setPage}>
      {error && <p className="mb-4 rounded-md border border-coral/40 bg-coral/10 p-3 text-coral">{error}</p>}
      {pages[page] || pages.dashboard}
    </Shell>
  );
}
