import { useEffect, useState } from "react";

// Listings and posts return one page at a time. Fetch one extra row to
// distinguish a full last page from a page with more results.
export default function useDashboardRows(endpoint, field, paginated = false) {
  const [rows, setRows] = useState([]);
  const [limit, setLimit] = useState(9);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const url = new URL(endpoint, window.location.origin);
        if (paginated) url.searchParams.set("limit", limit + 1);
        const response = await fetch(url, { signal: controller.signal });
        if (response.status === 401 || response.status === 403) {
          setError("Please sign in again with an admin account.");
          return;
        }
        if (!response.ok) throw new Error();
        const data = await response.json();
        const items = field ? data[field] : data;
        if (!Array.isArray(items)) throw new Error();
        setRows(paginated ? items.slice(0, limit) : items);
        setMore(paginated && items.length > limit);
      } catch {
        if (!controller.signal.aborted) setError("Could not load records. Refresh to retry.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [endpoint, field, limit, paginated]);

  return { rows, setRows, loading, error, setError, more, showMore: () => setLimit(n => n + 9) };
}
