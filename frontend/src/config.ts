const env = import.meta.env;

export interface EntraConfig {
  clientId: string;
  tenantId: string;
  apiScope: string;
  redirectUri: string;
}

export interface AppConfig {
  apiBaseUrl: string;
  entra: EntraConfig;
}

export const config: AppConfig = {
  apiBaseUrl: env.VITE_API_BASE_URL || '/api',
  entra: {
    clientId: env.VITE_ENTRA_CLIENT_ID ?? '',
    tenantId: env.VITE_ENTRA_TENANT_ID ?? '',
    apiScope: env.VITE_ENTRA_API_SCOPE ?? '',
    redirectUri: env.VITE_ENTRA_REDIRECT_URI || window.location.origin,
  },
};
