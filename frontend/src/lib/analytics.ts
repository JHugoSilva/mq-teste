export type RestoreEvent = "project.snapshot_restore_selected" | "project.snapshot_restore_confirmed" | "project.snapshot_restore_cancelled";
export function trackRestore(event: RestoreEvent) {
  window.dispatchEvent(new CustomEvent("lista:analytics", { detail: { event, properties: {} } }));
}
