/**
 * Tiny pagination helpers shared by list pages that query Prisma directly.
 * Page numbers are 1-based; "page 1" keeps a clean URL without ?page=1.
 */
const MAX_PAGE = 50_000;

export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw ?? "1");
  if (!Number.isInteger(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_PAGE);
}

export function skipForPage(page: number, pageSize: number): number {
  return (page - 1) * pageSize;
}

export function buildPageHref(pathname: string, page: number): string {
  return page <= 1 ? pathname : `${pathname}?page=${page}`;
}

export function hasNextPage(rowCount: number, page: number, pageSize: number): boolean {
  return skipForPage(page, pageSize) + rowCount > page * pageSize;
}
