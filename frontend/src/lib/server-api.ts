import type { CategoryItem, Deal, DealDetail, StoreItem } from "./api";

// No servidor, prefere a rede interna do Docker (sem rate limit nem volta pela internet).
// Fora dela (Vercel, dev, build) cai na URL pública.
const API_BASE =
  process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001";

const REVALIDATE_SECONDS = 600;
const REQUEST_TIMEOUT_MS = 8000;
const SITEMAP_TIMEOUT_MS = 30000;
const MAX_SITEMAP_PRODUCTS = 45000; // um sitemap aceita até 50.000 URLs

interface DealsPage {
  items: Deal[];
  total: number;
}

async function fetchFromApi(path: string): Promise<Response | null> {
  try {
    return await fetch(`${API_BASE}${path}`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), // uma chamada travada não pode segurar a página inteira
    });
  } catch (err) {
    console.error(`[server-api] Falha de rede em ${path}:`, err);
    return null;
  }
}

async function getJson<T>(path: string): Promise<T | null> {
  const res = await fetchFromApi(path);
  if (!res || !res.ok) return null;
  return (await res.json()) as T;
}

/**
 * Retorna null apenas quando a API confirma que o produto não existe (404).
 * Falhas transitórias lançam erro: assim o Google recebe 5xx (e tenta de novo)
 * em vez de um 404 que derrubaria a página do índice.
 */
export async function getDealDetail(id: string): Promise<DealDetail | null> {
  const res = await fetchFromApi(`/api/deals/${encodeURIComponent(id)}`);
  if (!res) throw new Error(`API indisponível ao carregar o produto ${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API respondeu ${res.status} ao carregar o produto ${id}`);
  return (await res.json()) as DealDetail;
}

export async function getDealsPage(params: {
  limit: number;
  offset: number;
  sort?: string;
  minDiscount?: number;
  source?: string;
  onlyDrops?: boolean;
}): Promise<DealsPage | null> {
  const query = new URLSearchParams({
    limit: String(params.limit),
    offset: String(params.offset),
    sort: params.sort ?? "recent",
  });
  if (params.minDiscount) query.set("min_discount", String(params.minDiscount));
  if (params.source) query.set("source", params.source);
  if (params.onlyDrops) query.set("only_drops", "true");
  const res = await fetchFromApi(`/api/deals?${query.toString()}`);
  if (!res || !res.ok) return null;
  const total = parseInt(res.headers.get("X-Total-Count") || "0", 10);
  return { items: (await res.json()) as Deal[], total };
}

/** Ofertas mais clicadas pelos visitantes na janela de dias (cliques reais registrados no redirecionamento). */
export async function getPopularDeals(days: number, limit: number): Promise<Deal[]> {
  return (await getJson<Deal[]>(`/api/deals/popular?days=${days}&limit=${limit}`)) ?? [];
}

export function getCategories(): Promise<CategoryItem[] | null> {
  return getJson<CategoryItem[]>("/api/categories");
}

export function getStores(): Promise<StoreItem[] | null> {
  return getJson<StoreItem[]>("/api/stores");
}

/**
 * Id + última atualização de todas as ofertas listáveis, para o sitemap, em um pedido só.
 * Paginar /api/deals eram ~300 pedidos, que esgotavam as conexões da API.
 */
export async function getSitemapProducts(): Promise<Pick<Deal, "id" | "last_updated">[]> {
  const res = await fetch(`${API_BASE}/api/sitemap-ids`, {
    cache: "no-store", // resposta grande demais para o cache de fetch do Next; o sitemap tem cache próprio
    signal: AbortSignal.timeout(SITEMAP_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`API respondeu ${res.status} em /api/sitemap-ids`);
  const rows = (await res.json()) as Pick<Deal, "id" | "last_updated">[];
  return rows.slice(0, MAX_SITEMAP_PRODUCTS);
}
