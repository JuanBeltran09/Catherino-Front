import { useEffect, useMemo, useState } from 'react';

interface UsePaginationOptions {
  defaultPageSize?: number;
  resetDeps?: unknown[];
}

export function usePagination<T>(
  items: T[],
  { defaultPageSize = 10, resetDeps = [] }: UsePaginationOptions = {},
) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const resetSignature = JSON.stringify(resetDeps);
  useEffect(() => {
    setCurrentPage(1);
  }, [resetSignature, pageSize]);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  return {
    currentPage: safePage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  };
}
