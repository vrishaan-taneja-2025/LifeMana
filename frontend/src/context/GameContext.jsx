import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "/api";
const GameContext = createContext(null);

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || "Request failed");
  }

  if (response.status === 204) return null;
  return response.json().catch(() => null);
}

export function GameProvider({ children }) {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setState(await request("/state"));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const onboard = useCallback(async (payload) => {
    setLoading(true);
    setError("");
    try {
      setState(
        await request("/onboarding", {
          method: "POST",
          body: JSON.stringify(payload)
        })
      );
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const completeQuest = useCallback(async (id) => {
    setState(await request(`/quests/${id}/complete`, { method: "PATCH" }));
  }, []);

  const addQuest = useCallback(async (payload) => {
    setState(
      await request("/quests", {
        method: "POST",
        body: JSON.stringify(payload)
      })
    );
  }, []);

  const draftQuest = useCallback(async (payload) => {
    return request("/quests/draft", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }, []);

  const updateQuest = useCallback(async (id, payload) => {
    setState(
      await request(`/quests/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
      })
    );
  }, []);

  const deleteQuest = useCallback(async (id) => {
    setState(await request(`/quests/${id}`, { method: "DELETE" }));
  }, []);

  const regenerateDailyQuests = useCallback(async () => {
    setState(await request("/daily-quests/regenerate?all=true", { method: "POST" }));
  }, []);

  const updateChallengeLevel = useCallback(async (challengeLevel) => {
    setState(
      await request("/challenge-level", {
        method: "PATCH",
        body: JSON.stringify({ challengeLevel })
      })
    );
  }, []);

  const switchFaction = useCallback(async (faction) => {
    setState(
      await request("/faction", {
        method: "PATCH",
        body: JSON.stringify({ faction })
      })
    );
  }, []);

  const submitLifeUpdate = useCallback(async (entry) => {
    setState(
      await request("/life-update", {
        method: "POST",
        body: JSON.stringify({ entry })
      })
    );
  }, []);

  const reset = useCallback(async () => {
    setState(await request("/reset", { method: "DELETE" }));
  }, []);

  const value = useMemo(
    () => ({
      state,
      loading,
      error,
      refresh,
      onboard,
      completeQuest,
      addQuest,
      draftQuest,
      updateQuest,
      deleteQuest,
      regenerateDailyQuests,
      updateChallengeLevel,
      switchFaction,
      submitLifeUpdate,
      reset
    }),
    [state, loading, error, refresh, onboard, completeQuest, addQuest, draftQuest, updateQuest, deleteQuest, regenerateDailyQuests, updateChallengeLevel, switchFaction, submitLifeUpdate, reset]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame must be used inside GameProvider");
  return context;
}
