"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "./button";
import { trackRestore } from "../lib/analytics";
import { listaApi } from "../lib/api-client";
import {
  diffAgainstSnapshot,
  type HistoryEntry,
  type Item,
  type Snapshot,
} from "../lib/list-history";

// Componente simples para simular carregamento (Skeleton)
function SkeletonBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 animate-pulse" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-11 w-full rounded-lg border border-list-border bg-list-surface/60"
        />
      ))}
    </div>
  );
}

export default function ListWorkspace() {
  const [items, setItems] = useState<Item[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [snapshotName, setSnapshotName] = useState("");
  const [restoreId, setRestoreId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmingCardId, setConfirmingCardId] = useState<string | null>(null);

  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  // Estados de feedback visual
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Timer automático para limpar mensagens de sucesso após 4 segundos
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(null), 4000);
    return () => clearTimeout(timer);
  }, [success]);

  // Helper único para buscar e mapear dados (elimina duplicação)
  const buscarESincronizar = useCallback(async () => {
    const [itensApi, snapshotsApi, historicoApi] = await Promise.all([
      listaApi.listarItens(),
      listaApi.listarSnapshots(),
      listaApi.listarHistorico(),
    ]);

    setItems(itensApi.map((it) => ({ id: String(it.id), text: it.titulo })));
    setSnapshots(
      snapshotsApi.map((s) => ({
        id: String(s.id),
        at: new Date(s.criadoEm).getTime(),
        name: s.nome,
        items: s.itens.map((it) => ({ id: String(it.id), text: it.titulo })),
        history: [],
      }))
    );
    setHistory(
      historicoApi.map((h) => ({
        id: String(h.id),
        at: new Date(h.criacao).getTime(),
        description: h.mensagem,
      }))
    );
  }, []);

  const carregarInicial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await buscarESincronizar();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível carregar os dados da lista."
      );
    } finally {
      setLoading(false);
    }
  }, [buscarESincronizar]);

  useEffect(() => {
    void carregarInicial();
  }, [carregarInicial]);

  // Wrapper de mutação com feedback de sucesso e erro
  const executar = async (fn: () => Promise<void>, mensagemSucesso?: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await fn();
      await buscarESincronizar();
      if (mensagemSucesso) {
        setSuccess(mensagemSucesso);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao comunicar com a API.");
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    const t = draft.trim();
    if (!t) {
      setError("Escreva algo para adicionar à lista.");
      return;
    }
    await executar(async () => {
      await listaApi.inserir(t);
      setDraft("");
    }, `Item "${t}" adicionado com sucesso.`);
  };

  const remove = async (it: Item) => {
    await executar(async () => {
      await listaApi.remover(Number(it.id));
    }, `Item "${it.text}" removido.`);
  };

  const saveEdit = async (it: Item) => {
    const t = editText.trim();
    if (!t) {
      setError("O título do item não pode ficar vazio.");
      return;
    }
    if (t !== it.text) {
      await executar(async () => {
        await listaApi.atualizar(Number(it.id), { titulo: t });
      }, "Item atualizado.");
    }
    setEditingId(null);
  };

  const move = async (from: number, to: number) => {
    const it = items[from];
    if (!it || to < 0 || to >= items.length || from === to) return;
    await executar(async () => {
      await listaApi.atualizar(Number(it.id), { ordem: to + 1 });
    }, `Posição de "${it.text}" atualizada.`);
  };

  const snapshot = async () => {
    const versao = `(V${snapshots.length + 1})`;
    const nome = snapshotName ? `${snapshotName.trim()} ${versao}` : `Snapshot ${versao}`;
    await executar(async () => {
      await listaApi.criarSnapshot(nome);
      setSnapshotName("");
    }, `Snapshot "${nome}" salvo.`);
  };

  const restore = async (s: Snapshot) => {
    await executar(async () => {
      await listaApi.restaurarSnapshot(Number(s.id));
      setConfirming(false);
      setConfirmingCardId(null);
      setRestoreId(null);
    }, `Lista restaurada para "${s.name}".`);
  };

  const handleExcluirSnapshot = async (s: Snapshot) => {
    await executar(async () => {
      await listaApi.excluirSnapshot(Number(s.id));
      if (restoreId === s.id) {
        setRestoreId(null);
        setConfirming(false);
      }
      if (confirmingCardId === s.id) {
        setConfirmingCardId(null);
      }
    }, `Snapshot "${s.name}" excluído.`);
  };

  const chosen = snapshots.find((s) => s.id === restoreId) ?? null;

  const btn =
    "cursor-pointer rounded-md border border-list-input px-2 py-1 text-xs hover:bg-list-hover disabled:cursor-not-allowed disabled:opacity-30 transition-opacity";

  const diffLabel = (s: Snapshot) => {
    const d = diffAgainstSnapshot(items, s.items);
    const parts: string[] = [];
    if (d.added.length) parts.push(`${d.added.length} novo${d.added.length > 1 ? "s" : ""}`);
    if (d.removed.length) parts.push(`${d.removed.length} removido${d.removed.length > 1 ? "s" : ""}`);
    if (d.moved.length) parts.push(`${d.moved.length} movido${d.moved.length > 1 ? "s" : ""}`);
    return parts.length ? parts.join(", ") : "sem mudanças desde então";
  };

  return (
    <main className="min-h-screen bg-list-background px-4 py-12 text-list-foreground">
      <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[1fr_1fr]">
        {/* Banner de Erro com botão de tentar novamente e fechar */}
        {error && (
          <div
            role="alert"
            className="md:col-span-2 flex items-center justify-between gap-4 rounded-lg border border-list-danger bg-list-surface p-3 text-sm text-list-danger"
          >
            <span>{error}</span>
            <div className="flex items-center gap-2 shrink-0">
              {items.length === 0 && (
                <Button
                  type="button"
                  onClick={() => void carregarInicial()}
                  className="cursor-pointer rounded border border-list-danger px-2 py-1 text-xs hover:bg-list-danger/10"
                >
                  Tentar novamente
                </Button>
              )}
              <button
                type="button"
                aria-label="Fechar alerta"
                onClick={() => setError(null)}
                className="cursor-pointer px-1.5 text-base font-bold leading-none opacity-70 hover:opacity-100"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Toast/Banner de Sucesso */}
        {success && (
          <div
            role="status"
            className="md:col-span-2 flex items-center justify-between gap-4 rounded-lg border border-emerald-600/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300"
          >
            <span>{success}</span>
            <button
              type="button"
              aria-label="Fechar notificação"
              onClick={() => setSuccess(null)}
              className="cursor-pointer px-1.5 text-base font-bold leading-none opacity-70 hover:opacity-100"
            >
              ×
            </button>
          </div>
        )}

        <section className="md:col-span-2">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-4xl">Minha lista</h1>
            {busy && (
              <span className="text-xs font-medium text-list-muted animate-pulse">
                Sincronizando alterações...
              </span>
            )}
          </div>

          <form
            className="mt-6 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void add();
            }}
          >
            <input
              aria-label="Novo elemento"
              value={draft}
              disabled={loading || busy}
              onChange={(e) => {
                setDraft(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Novo elemento…"
              className="min-w-0 flex-1 rounded-md border border-list-input bg-list-surface px-3 py-2 disabled:opacity-50"
            />
            <Button
              type="submit"
              disabled={loading || busy}
              className="cursor-pointer rounded-md bg-list-foreground px-4 py-2 text-list-surface disabled:cursor-not-allowed disabled:opacity-30"
            >
              {busy ? "Salvando..." : "Adicionar"}
            </Button>
          </form>

          <div className="mt-6">
            {loading ? (
              <SkeletonBlock rows={4} />
            ) : (
              <ol className="space-y-2">
                {items.length === 0 && <p className="text-list-subtle">A lista está vazia.</p>}
                {items.map((it, i) => (
                  <li
                    key={it.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg border border-list-border bg-list-surface p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
                  >
                    <span className="w-6 text-right font-mono text-sm text-list-faint">{i + 1}</span>
                    {editingId === it.id ? (
                      <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void saveEdit(it);
                        }}
                      >
                        <input
                          aria-label="Editar elemento"
                          autoFocus
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="min-w-0 flex-1 rounded border border-list-input px-2 py-1"
                        />
                        <Button type="submit" disabled={busy} className={btn}>
                          {busy ? "Salvando..." : "Salvar"}
                        </Button>
                        <Button
                          type="button"
                          className={btn}
                          onClick={() => {
                            setEditingId(null);
                            setError(null);
                          }}
                        >
                          Cancelar
                        </Button>
                      </form>
                    ) : (
                      <span className="truncate">{it.text}</span>
                    )}
                    <div className="col-span-2 flex flex-wrap items-center gap-1 sm:col-span-1">
                      <Button
                        className={btn}
                        aria-label={`Subir ${it.text}`}
                        disabled={busy || i === 0}
                        onClick={() => void move(i, i - 1)}
                      >
                        ↑
                      </Button>
                      <Button
                        className={btn}
                        aria-label={`Descer ${it.text}`}
                        disabled={busy || i === items.length - 1}
                        onClick={() => void move(i, i + 1)}
                      >
                        ↓
                      </Button>
                      <select
                        aria-label={`Posição de ${it.text}`}
                        className="cursor-pointer rounded-md border border-list-input px-1 py-1 text-xs disabled:cursor-not-allowed"
                        disabled={busy}
                        value={i}
                        onChange={(e) => void move(i, Number(e.target.value))}
                      >
                        {items.map((_, p) => (
                          <option key={p} value={p}>
                            Pos. {p + 1}
                          </option>
                        ))}
                      </select>
                      <Button
                        className={btn}
                        disabled={busy}
                        onClick={() => {
                          setEditingId(it.id);
                          setEditText(it.text);
                          setError(null);
                        }}
                      >
                        Editar
                      </Button>
                      <Button
                        className={`${btn} text-list-danger`}
                        disabled={busy}
                        onClick={() => void remove(it)}
                      >
                        Remover
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        <aside>
          <div>
            <h2 className="font-serif text-2xl">Snapshots</h2>
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void snapshot();
              }}
            >
              <input
                aria-label="Nome do snapshot"
                value={snapshotName}
                disabled={loading || busy}
                onChange={(e) => setSnapshotName(e.target.value)}
                placeholder="Nome (opcional)"
                className="min-w-0 flex-1 rounded-md border border-list-input bg-list-surface px-3 py-2 text-sm disabled:opacity-50"
              />
              <Button
                type="submit"
                disabled={loading || busy || items.length === 0}
                className="cursor-pointer rounded-md border border-list-foreground px-3 py-2 text-sm hover:bg-list-hover disabled:cursor-not-allowed disabled:opacity-30"
              >
                {busy ? "Salvando..." : "Tirar snapshot"}
              </Button>
            </form>

            <div className="mt-4">
              {loading ? (
                <SkeletonBlock rows={2} />
              ) : (
                <ul className="space-y-3">
                  {snapshots.length === 0 && (
                    <p className="text-sm text-list-subtle">Nenhum snapshot ainda.</p>
                  )}
                  {snapshots.map((s) => (
                    <li
                      key={s.id}
                      className="rounded-lg border border-list-border bg-list-surface p-3"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate font-medium">{s.name}</span>
                        <span className="shrink-0 text-xs text-list-subtle">
                          {new Date(s.at).toLocaleString("pt-BR")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-list-muted">
                        {s.items.length} elemento(s) · {diffLabel(s)}
                      </p>
                      <ol className="mt-2 space-y-1 text-sm text-list-secondary">
                        {s.items.length === 0 && <li className="text-list-subtle">Lista vazia.</li>}
                        {s.items.map((it, i) => (
                          <li key={it.id} className="flex gap-2">
                            <span className="font-mono text-xs text-list-faint">{i + 1}</span>
                            <span className="truncate">{it.text}</span>
                          </li>
                        ))}
                      </ol>

                      {/* Confirmação padronizada também nos cards */}
                      <div className="mt-3 flex items-center gap-1.5">
                        {confirmingCardId === s.id ? (
                          <>
                            <span className="text-xs text-list-secondary">Confirmar?</span>
                            <Button
                              className="cursor-pointer rounded-md bg-list-confirm px-2 py-1 text-xs text-list-surface disabled:cursor-not-allowed disabled:opacity-30"
                              disabled={busy}
                              onClick={() => void restore(s)}
                            >
                              Sim
                            </Button>
                            <Button
                              className={btn}
                              disabled={busy}
                              onClick={() => setConfirmingCardId(null)}
                            >
                              Não
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              className={btn}
                              disabled={busy}
                              onClick={() => setConfirmingCardId(s.id)}
                            >
                              Restaurar
                            </Button>
                            <Button
                              className={`${btn} text-list-danger`}
                              disabled={busy}
                              onClick={() => void handleExcluirSnapshot(s)}
                            >
                              Excluir
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <section className="mt-10 rounded-lg border border-list-input bg-list-surface p-4">
            <h2 className="font-serif text-xl">Restaurar</h2>
            <p className="mt-1 text-sm text-list-muted">
              Escolha um snapshot e a lista volta a ser exatamente como estava naquele momento.
            </p>
            {snapshots.length === 0 ? (
              <p className="mt-3 text-sm text-list-subtle">
                Nenhum snapshot ainda. Tire um acima para poder restaurar depois.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  aria-label="Snapshot para restaurar"
                  className="cursor-pointer min-w-0 flex-1 rounded-md border border-list-input px-2 py-1.5 text-sm disabled:cursor-not-allowed"
                  value={restoreId ?? ""}
                  disabled={loading || busy}
                  onChange={(e) => {
                    setRestoreId(e.target.value || null);
                    setConfirming(false);
                    if (e.target.value) trackRestore("project.snapshot_restore_selected");
                  }}
                >
                  <option value="">Selecione um snapshot…</option>
                  {snapshots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {new Date(s.at).toLocaleDateString("pt-BR")}{" "}
                      {new Date(s.at).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </option>
                  ))}
                </select>
                {!confirming ? (
                  <Button
                    className="cursor-pointer rounded-md bg-list-foreground px-4 py-1.5 text-sm text-list-surface disabled:cursor-not-allowed disabled:opacity-30"
                    disabled={loading || busy || !chosen}
                    onClick={() => setConfirming(true)}
                  >
                    Restaurar
                  </Button>
                ) : (
                  <span className="flex items-center gap-2 text-sm">
                    <span className="text-list-secondary">Voltar para &quot;{chosen?.name}&quot;?</span>
                    <Button
                      className={btn}
                      disabled={busy}
                      onClick={() => {
                        setConfirming(false);
                        trackRestore("project.snapshot_restore_cancelled");
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button
                      className="cursor-pointer rounded-md bg-list-confirm px-3 py-1 text-xs text-list-surface hover:bg-list-confirm-hover disabled:cursor-not-allowed disabled:opacity-30"
                      disabled={busy}
                      onClick={() => {
                        if (!chosen) return;
                        void restore(chosen);
                        trackRestore("project.snapshot_restore_confirmed");
                      }}
                    >
                      {busy ? "Restaurando..." : "Confirmar"}
                    </Button>
                  </span>
                )}
              </div>
            )}
            {chosen && <p className="mt-2 text-xs text-list-muted">Mudaria: {diffLabel(chosen)}.</p>}
          </section>
        </aside>

        <aside>
          <h2 className="font-serif text-2xl">Histórico</h2>
          <div className="mt-6">
            {loading ? (
              <SkeletonBlock rows={5} />
            ) : (
              <ul className="space-y-2 text-sm">
                {history.length === 0 && <p className="text-list-subtle">Nenhuma alteração ainda.</p>}
                {history.map((h) => (
                  <li key={h.id} className="border-l-2 border-list-history pl-3">
                    <div>{h.description}</div>
                    <div className="text-xs text-list-subtle">
                      {new Date(h.at).toLocaleTimeString("pt-BR")}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}