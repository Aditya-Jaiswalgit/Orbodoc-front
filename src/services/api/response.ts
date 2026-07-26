import { DEFAULT_PAGE_SIZE } from "@/config/pagination";

export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  pages: number;
};

export function asArray<T>(input: unknown): T[] {
  if (Array.isArray(input)) return input as T[];
  if (input && typeof input === "object") {
    const obj = input as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as T[];
    if (obj.data && typeof obj.data === "object") {
      const nested = obj.data as Record<string, unknown>;
      if (Array.isArray(nested.data)) return nested.data as T[];
      if (Array.isArray(nested.rows)) return nested.rows as T[];
    }
    if (Array.isArray(obj.rows)) return obj.rows as T[];
    if (Array.isArray(obj.items)) return obj.items as T[];
  }
  return [];
}

export function asPagination(input: unknown): PaginationMeta {
  const fallback: PaginationMeta = {
    total: 0,
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    pages: 1,
  };
  if (!input || typeof input !== "object") return fallback;
  const obj = input as Record<string, unknown>;
  const source =
    (obj.pagination as Record<string, unknown> | undefined) ||
    (obj.data as Record<string, unknown> | undefined) ||
    obj;

  const total = Number(source.total ?? 0);
  const page = Number(source.page ?? 1);
  const limit = Number(source.limit ?? DEFAULT_PAGE_SIZE);
  const pages = Number(source.pages ?? (limit > 0 ? Math.ceil(total / limit) : 1));

  return {
    total: Number.isFinite(total) ? total : 0,
    page: Number.isFinite(page) ? page : 1,
    limit: Number.isFinite(limit) ? limit : DEFAULT_PAGE_SIZE,
    pages: Number.isFinite(pages) ? pages : 1,
  };
}
