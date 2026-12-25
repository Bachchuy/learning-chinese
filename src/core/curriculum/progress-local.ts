// Device-local curriculum checkpoints. Never a replacement for the future server outbox.
export type LocalLessonRecord = {
  version: 1;
  fields: Record<string, unknown>;
  updatedAt: number;
  completedAt?: number;
};

export const progressPrefix = "nunepaho:curriculum:v1:";

export function storageKey(scope: string, lesson: string) {
  return progressPrefix + encodeURIComponent(scope) + ":" + lesson;
}

export function parseRecord(raw: string | null): LocalLessonRecord | null {
  if (raw === null) {
    return null;
  }
  const x = JSON.parse(raw) as LocalLessonRecord;
  if (
    x.version !== 1 ||
    !x.fields ||
    typeof x.fields !== "object" ||
    Array.isArray(x.fields) ||
    !Number.isFinite(x.updatedAt) ||
    (x.completedAt !== undefined && !Number.isFinite(x.completedAt))
  ) {
    throw new Error("Invalid checkpoint");
  }
  return x;
}

export function changeField(
  previous: LocalLessonRecord | null,
  field: string,
  value: unknown,
  now = Date.now()
): LocalLessonRecord {
  const record: LocalLessonRecord = {
    version: 1,
    fields: { ...previous?.fields, [field]: value },
    updatedAt: now,
    completedAt: previous?.completedAt,
  };
  if ((field === "finished" || field === "done") && value === true) {
    record.completedAt ??= now;
  }
  return record;
}

export function summarizeProgress(
  records: Readonly<Record<string, LocalLessonRecord | null>>,
  keys: readonly string[]
) {
  const completed = keys.filter((k) => records[k]?.completedAt !== undefined);
  const active = keys
    .filter((k) => records[k] && !completed.includes(k))
    .sort((a, b) => (records[b]?.updatedAt ?? 0) - (records[a]?.updatedAt ?? 0));
  return {
    completed,
    active,
    next: active[0] ?? keys.find((k) => !completed.includes(k)) ?? keys[0] ?? null,
  };
}

export function mergeLessonRecord(
  local: LocalLessonRecord | null,
  remote: LocalLessonRecord | null
): LocalLessonRecord | null {
  if (!local) {
    return remote;
  }
  if (!remote) {
    return local;
  }
  let completedAt: number | undefined;
  if (local.completedAt !== undefined && remote.completedAt !== undefined) {
    completedAt = Math.min(local.completedAt, remote.completedAt);
  } else {
    completedAt = local.completedAt ?? remote.completedAt;
  }
  const fields =
    remote.updatedAt >= local.updatedAt
      ? { ...local.fields, ...remote.fields }
      : { ...remote.fields, ...local.fields };
  return {
    version: 1,
    fields,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    ...(completedAt !== undefined ? { completedAt } : {}),
  };
}
