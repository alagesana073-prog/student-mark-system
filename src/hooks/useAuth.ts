import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Teacher } from '@workspace/api-zod';

export function useAuth() {
  const { data: teacher, isLoading, error } = useQuery<Teacher>({
    queryKey: ['auth', 'me'],
    queryFn: () => api('/auth/me'),
    retry: false,
    staleTime: Infinity,
  });

  return {
    teacher: teacher ?? null,
    isLoading,
    isAuthenticated: !!teacher,
    error,
  };
}
