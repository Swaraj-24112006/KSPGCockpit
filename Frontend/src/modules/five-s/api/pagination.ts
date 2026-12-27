export interface PagedResponse<T> {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: T[];
}

export async function fetchAllPages<T>(
  fetchPage: (path: string) => Promise<PagedResponse<T>>,
  basePath: string,
  params?: Record<string, string>
): Promise<T[]> {
  const baseParams = new URLSearchParams(params || {});
  const items: T[] = [];
  const seenPages = new Set<string>();
  let pageParam = baseParams.get('page') || '1';

  while (true) {
    seenPages.add(pageParam);
    const query = new URLSearchParams(baseParams);
    if (pageParam === '1' && !baseParams.has('page')) {
      query.delete('page');
    } else {
      query.set('page', pageParam);
    }
    const qs = query.toString();
    const res = await fetchPage(qs ? `${basePath}?${qs}` : basePath);
    items.push(...res.results);

    if (!res.next) {
      break;
    }
    const parsedNext = new URL(res.next, 'http://localhost');
    const nextPage = parsedNext.searchParams.get('page');
    if (!nextPage || seenPages.has(nextPage)) {
      break;
    }
    pageParam = nextPage;
  }

  return items;
}
