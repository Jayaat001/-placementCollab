import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Run an async loader and track { data, loading, error }.
 * `deps` re-run the loader; `refetch()` re-runs it manually. Stale responses are ignored.
 * Pass `{ skip: true }` to defer loading.
 */
export function useApi(loader, deps = [], { skip = false, initialData = null } = {}) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState(null);
  const requestId = useRef(0);
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const run = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await loaderRef.current();
      if (id === requestId.current) setData(result);
      return result;
    } catch (err) {
      if (id === requestId.current) setError(err);
      return undefined;
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skip) return undefined;
    run();
    return () => {
      // invalidate in-flight request on dependency change/unmount
      requestId.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip, run, ...deps]);

  return { data, setData, loading, error, refetch: run };
}

export default useApi;
