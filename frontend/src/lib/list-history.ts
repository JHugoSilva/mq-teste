export type Item = { id: string; text: string };
export type HistoryEntry = { id: string; at: number; description: string };

export function addItem(list: Item[], item: Item): Item[] {
  return [...list, item];
}
export function removeItem(list: Item[], id: string): Item[] {
  return list.filter((i) => i.id !== id);
}
export function editItem(list: Item[], id: string, text: string): Item[] {
  return list.map((i) => (i.id === id ? { ...i, text } : i));
}
export function moveItem(list: Item[], from: number, to: number): Item[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  if (!moved) return list;
  next.splice(to, 0, moved);
  return next;
}

export type Snapshot = {
  id: string;
  at: number;
  name: string;
  items: Item[];
  history: HistoryEntry[];
};

export function takeSnapshot(snapshots: Snapshot[], snapshot: Snapshot): Snapshot[] {
  return [snapshot, ...snapshots];
}

export function removeSnapshot(snapshots: Snapshot[], id: string): Snapshot[] {
  return snapshots.filter((s) => s.id !== id);
}

export type SnapshotDiff = {
  added: Item[];
  removed: Item[];
  moved: { id: string; text: string; from: number; to: number }[];
};

export function diffAgainstSnapshot(current: Item[], snapshot: Item[]): SnapshotDiff {
  const added = current.filter((c) => !snapshot.some((s) => s.id === c.id));
  const removed = snapshot.filter((s) => !current.some((c) => c.id === s.id));
  const moved: SnapshotDiff["moved"] = [];
  current.forEach((c, to) => {
    const from = snapshot.findIndex((s) => s.id === c.id);
    if (from !== -1 && from !== to) moved.push({ id: c.id, text: c.text, from, to });
  });
  return { added, removed, moved };
}
