import { useState, useCallback } from 'react';
import { APIError } from '@/services/api';

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface UseApiReturn<T> extends UseApiState<T> {
  execute: (...args: unknown[]) => Promise<T | null>;
  reset: () => void;
}

export function useApi<T>(
  apiFunction: (...args: unknown[]) => Promise<T>
): UseApiReturn<T> {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
  });

  const execute = useCallback(
    async (...args: unknown[]): Promise<T | null> => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      
      try {
        const result = await apiFunction(...args);
        setState({ data: result, loading: false, error: null });
        return result;
      } catch (error) {
        const errorMessage =
          error instanceof APIError
            ? error.message
            : error instanceof Error
            ? error.message
            : 'An unexpected error occurred';
        
        setState((prev) => ({ ...prev, loading: false, error: errorMessage }));
        return null;
      }
    },
    [apiFunction]
  );

  const reset = useCallback(() => {
    setState({ data: null, loading: false, error: null });
  }, []);

  return { ...state, execute, reset };
}

// Hook for immediate execution on mount
export function useApiOnMount<T>(
  apiFunction: () => Promise<T>,
  deps: unknown[] = []
): UseApiState<T> & { refetch: () => Promise<T | null> } {
  const { data, loading, error, execute } = useApi(apiFunction);

  // Using useCallback to memoize refetch
  const refetch = useCallback(() => execute(), [execute]);

  // Effect to fetch on mount - handled by the component using this hook
  
  return { data, loading, error, refetch };
}
