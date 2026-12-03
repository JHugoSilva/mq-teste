export interface ItemLista {
  id: number;
  titulo: string;
  ordem: number;
}

export interface SnapshotItem {
  id: number;
  titulo: string;
  ordem: number;
}

export interface SnapshotRecord {
  id: number;
  nome: string;
  itens: SnapshotItem[];
  criadoEm: string;
}

export interface HistoricoRecord {
  id: number;
  mensagem: string;
  ordem: number;
  snapshot?: SnapshotItem[] | null;
  criacao: string;
  dataAlteracao?: string;
}

export interface AtualizarItemPayload {
  titulo?: string;
  ordem?: number;
}

const RAW_API_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3000';
const API_URL = RAW_API_URL.replace(/\/+$/, '');

function extrairMensagemErro(rawText: string, status: number): string {
  if (!rawText) {
    return `Erro na requisição (${status})`;
  }

  try {
    const parsed = JSON.parse(rawText) as { message?: string | string[] };
    if (Array.isArray(parsed.message)) {
      return parsed.message.join(', ');
    }
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Resposta em texto puro; usa o próprio conteúdo abaixo
  }

  return rawText;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const res = await fetch(`${API_URL}${normalizedPath}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(extrairMensagemErro(body, res.status));
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text().catch(() => '');
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export const listaApi = {
  listarItens: () => request<ItemLista[]>('/lista'),

  listarSnapshots: () => request<SnapshotRecord[]>('/lista/snapshots'),

  listarHistorico: () => request<HistoricoRecord[]>('/lista/historico'),

  inserir: (titulo: string) =>
    request<ItemLista>('/lista/itens', {
      method: 'POST',
      body: JSON.stringify({ titulo }),
    }),

  atualizar: (id: number, payload: AtualizarItemPayload) =>
    request<ItemLista>(`/lista/itens/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remover: (id: number) =>
    request<void>(`/lista/itens/${id}`, {
      method: 'DELETE',
    }),

  criarSnapshot: (nome?: string) =>
    request<SnapshotRecord>('/lista/snapshots', {
      method: 'POST',
      body: JSON.stringify(nome?.trim() ? { nome: nome.trim() } : {}),
    }),

  restaurarSnapshot: (id: number) =>
    request<ItemLista[]>(`/lista/snapshots/${id}/restaurar`, {
      method: 'POST',
    }),

  excluirSnapshot: (id: number) =>
    request<void>(`/lista/snapshots/${id}`, {
      method: 'DELETE',
    }),
};