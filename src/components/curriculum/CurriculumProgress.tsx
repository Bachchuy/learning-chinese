"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type SetStateAction,
} from "react";
import { createClient } from "@/lib/supabase/client";
import {
  changeField,
  mergeLessonRecord,
  parseRecord,
  storageKey,
  type LocalLessonRecord,
} from "@/core/curriculum/progress-local";
import { getCurriculumProgress, syncLessonProgress } from "@/server/actions/curriculum";

const Scope = createContext<string | null>(null);
const EVENT = "nunepaho-curriculum-progress";
const ERROR = "nunepaho-curriculum-save-error";

function subscribe(fn: () => void) {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
}

function serverSnapshot() {
  return null;
}

function report() {
  window.dispatchEvent(new Event(ERROR));
}

function pushCloud(lesson: string, record: LocalLessonRecord) {
  void syncLessonProgress(lesson, record).catch(() => {});
}

export function CurriculumProgressProvider({ children }: { children: ReactNode }) {
  const [scope, setScope] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    const client = createClient();
    let live = true;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (live) {
        setScope(session?.user.id ? "account:" + session.user.id : "guest");
        setAuthError(false);
      }
    });
    client.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!live) return;
        if (sessionError) {
          setAuthError(true);
          return;
        }
        setScope(data.session?.user.id ? "account:" + data.session.user.id : "guest");
      })
      .catch(() => {
        if (live) setAuthError(true);
      });
    const listener = () => setError(true);
    window.addEventListener(ERROR, listener);
    return () => {
      live = false;
      subscription.unsubscribe();
      window.removeEventListener(ERROR, listener);
    };
  }, []);

  const activeScope = scope;

  useEffect(() => {
    if (!activeScope?.startsWith("account:")) return;
    let cancelled = false;
    getCurriculumProgress()
      .then((res) => {
        if (cancelled || !res.authenticated) return;
        for (const [lesson, remote] of Object.entries(res.records)) {
          try {
            const local = parseRecord(localStorage.getItem(storageKey(activeScope, lesson)));
            const merged = mergeLessonRecord(local, remote);
            if (!merged) continue;
            localStorage.setItem(storageKey(activeScope, lesson), JSON.stringify(merged));
            if (
              merged.updatedAt > remote.updatedAt ||
              (merged.completedAt !== undefined && remote.completedAt === undefined)
            ) {
              pushCloud(lesson, merged);
            }
          } catch {
            report();
          }
        }
        window.dispatchEvent(new Event(EVENT));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeScope]);

  if (!activeScope) {
    return (
      <div
        className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600"
        role="status"
      >
        {authError
          ? "Chưa xác định được phiên học. Hãy tải lại khi có kết nối; không ghi đè tiến độ cũ."
          : "Đang mở không gian học…"}
      </div>
    );
  }

  return (
    <Scope.Provider value={activeScope}>
      <div key={activeScope}>
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
          >
            Không lưu được tiến độ trên thiết bị. Hãy giải phóng dung lượng hoặc kiểm tra quyền lưu
            trữ trước khi tiếp tục. Dữ liệu cũ không bị xóa.
          </div>
        )}
        {children}
      </div>
    </Scope.Provider>
  );
}

export function PrivatePreviewProgressProvider({ children }: { children: ReactNode }) {
  return <Scope.Provider value="private-preview">{children}</Scope.Provider>;
}

export function useLessonVisit(lesson: string) {
  const scope = useContext(Scope);
  useEffect(() => {
    if (!scope) return;
    try {
      const key = storageKey(scope, lesson);
      const previous = parseRecord(localStorage.getItem(key));
      const next = changeField(previous, "visited", true);
      localStorage.setItem(key, JSON.stringify(next));
      if (scope.startsWith("account:")) pushCloud(lesson, next);
      window.dispatchEvent(new Event(EVENT));
    } catch {
      report();
    }
  }, [scope, lesson]);
}

export function useLessonRecord(lesson: string): LocalLessonRecord | null {
  const scope = useContext(Scope);
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return scope ? localStorage.getItem(storageKey(scope, lesson)) : null;
      } catch {
        return null;
      }
    },
    serverSnapshot
  );
  try {
    return parseRecord(raw);
  } catch {
    return null;
  }
}

export function useLessonField<T>(
  lesson: string,
  field: string,
  initial: T
): [T, (next: SetStateAction<T>) => void] {
  const scope = useContext(Scope);
  const record = useLessonRecord(lesson);
  const value = (record?.fields[field] ?? initial) as T;
  const set = (next: SetStateAction<T>) => {
    if (!scope) {
      report();
      return;
    }
    try {
      const key = storageKey(scope, lesson);
      const previous = parseRecord(localStorage.getItem(key));
      const old = (previous?.fields[field] ?? initial) as T;
      const changed = typeof next === "function" ? (next as (v: T) => T)(old) : next;
      const updated = changeField(previous, field, changed);
      localStorage.setItem(key, JSON.stringify(updated));
      if (scope.startsWith("account:")) pushCloud(lesson, updated);
      window.dispatchEvent(new Event(EVENT));
    } catch {
      report();
    }
  };
  return [value, set];
}

export function useRoadmapRecords(keys: readonly string[]) {
  const scope = useContext(Scope);
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return scope
          ? JSON.stringify(keys.map((k) => localStorage.getItem(storageKey(scope, k))))
          : null;
      } catch {
        return null;
      }
    },
    serverSnapshot
  );
  const result: Record<string, LocalLessonRecord | null> = {};
  try {
    const rows = raw ? (JSON.parse(raw) as (string | null)[]) : [];
    keys.forEach((k, i) => {
      try {
        result[k] = parseRecord(rows[i] ?? null);
      } catch {
        result[k] = null;
      }
    });
  } catch {}
  return result;
}
