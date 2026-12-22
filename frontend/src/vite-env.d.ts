/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENTRA_CLIENT_ID?: string;
  readonly VITE_ENTRA_TENANT_ID?: string;
  readonly VITE_ENTRA_API_SCOPE?: string;
  readonly VITE_REDIRECT_URI?: string;
  /** Test-only. 'true' swaps MSAL for the e2e mock provider. */
  readonly VITE_E2E_AUTH_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
