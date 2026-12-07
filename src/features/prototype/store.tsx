import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { initialState, transition, type Action, type State } from "./model";
import {
  parseState,
  readState,
  saveState,
  STORAGE_KEY,
  withSavedChanges,
  type StoragePort,
} from "./storage";
const UNREADABLE_SAVE =
  "Zapis w przeglądarce zmienił się i nie można go odczytać. Nie zostanie nadpisany. Wyeksportuj zmiany z tej karty w ustawieniach, a potem odśwież stronę.";
function browserStorage(): StoragePort | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function useStore() {
  const [loaded] = useState(() => readState(browserStorage()));
  const [state, setState] = useState(loaded.state);
  const [issue, setIssue] = useState(loaded.issue);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(loaded.blocked);
  const latest = useRef(state);
  // Changes that failed to save exist only in this tab and must not be replaced by an older save.
  const unsaved = useRef(false);
  function commit(next: State, replace = false) {
    latest.current = next;
    setState(next);
    setError("");
    if (blocked && !replace) return;
    try {
      saveState(browserStorage(), next);
      unsaved.current = false;
      setIssue("");
      if (replace) setBlocked(false);
    } catch (e) {
      unsaved.current = true;
      setIssue((e as Error).message);
    }
  }
  /** Reads the newest save before a change; returns false when that save must be protected. */
  function syncFromStorage() {
    if (blocked || unsaved.current) return true;
    let raw: string | null = null;
    try {
      raw = browserStorage()?.getItem(STORAGE_KEY) ?? null;
    } catch {
      return true;
    }
    if (raw === null) return true;
    try {
      latest.current = withSavedChanges(latest.current, raw);
      return true;
    } catch {
      setBlocked(true);
      setIssue(UNREADABLE_SAVE);
      return false;
    }
  }
  function run(action: Action) {
    const canSave = syncFromStorage();
    try {
      const next = transition(latest.current, action);
      if (canSave) commit(next);
      else {
        latest.current = next;
        setState(next);
        setError("");
      }
      return true;
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Sprawdź poprawność i długość wprowadzonych danych.",
      );
      return false;
    }
  }
  function importState(raw: string) {
    try {
      const next = parseState(raw);
      commit(next, true);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  useEffect(() => {
    if (blocked) return;
    function adopt(event: StorageEvent) {
      if (event.key !== STORAGE_KEY || event.newValue === null || unsaved.current) return;
      try {
        latest.current = withSavedChanges(latest.current, event.newValue);
        setState(latest.current);
      } catch {
        setBlocked(true);
        setIssue(UNREADABLE_SAVE);
      }
    }
    window.addEventListener("storage", adopt);
    return () => window.removeEventListener("storage", adopt);
  }, [blocked]);
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);
  return {
    state,
    issue,
    error,
    blocked,
    original: loaded.original,
    run,
    importState,
    clearError: () => setError(""),
    reset: () => commit(initialState(), true),
  };
}
type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);
export function PrototypeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function usePrototype() {
  const store = useContext(Context);
  if (!store) throw new Error("PrototypeProvider is required");
  return store;
}
