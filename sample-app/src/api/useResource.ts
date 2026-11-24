import { useCallback, useEffect, useState, type SetStateAction } from 'react';

interface ResourceState<T> {
  key: string;
  data: T | undefined;
  error: string | undefined;
}

/** Loads data for a key (e.g. a client ID) and lets the page replace it after a change. */
export function useResource<T>(key: string, load: (key: string) => Promise<T>) {
  const [state, setState] = useState<ResourceState<T>>({
    key,
    data: undefined,
    error: undefined,
  });

  if (state.key !== key) {
    setState({ key, data: undefined, error: undefined });
  }

  useEffect(() => {
    let current = true;
    load(key).then(
      (result) => {
        if (!current) return;
        setState({ key, data: result, error: undefined });
      },
      (cause: unknown) => {
        if (!current) return;
        setState({
          key,
          data: undefined,
          error: cause instanceof Error ? cause.message : 'Could not load.',
        });
      },
    );
    return () => {
      current = false;
    };
  }, [key, load]);

  const setData = useCallback(
    (next: SetStateAction<T | undefined>) => {
      setState((prev) => {
        const currentData = prev.key === key ? prev.data : undefined;
        const resolved =
          typeof next === 'function'
            ? (next as (prev: T | undefined) => T | undefined)(currentData)
            : next;
        return { key, data: resolved, error: undefined };
      });
    },
    [key],
  );

  const isCurrent = state.key === key;
  return {
    data: isCurrent ? state.data : undefined,
    error: isCurrent ? state.error : undefined,
    setData,
  };
}
