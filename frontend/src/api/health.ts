import { apiClient, type ApiClient, type RequestOptions } from './client';

/** Mirrors the JSON body returned by backend/api/controllers/health/check.ts. */
export interface HealthResponse {
  status: 'ok';
}

/** GET /api/health (public endpoint). */
export function getHealth(
  options?: RequestOptions,
  client: ApiClient = apiClient,
): Promise<HealthResponse> {
  return client.get<HealthResponse>('/health', options);
}
