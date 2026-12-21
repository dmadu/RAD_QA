import { PublicClientApplication, type Configuration } from '@azure/msal-browser';
import { config } from '../config';

export function buildMsalConfig(): Configuration {
  return {
    auth: {
      clientId: config.entra.clientId,
      authority: `https://login.microsoftonline.com/${config.entra.tenantId}`,
      redirectUri: config.entra.redirectUri,
      postLogoutRedirectUri: config.entra.redirectUri,
    },
    cache: {
      cacheLocation: 'sessionStorage',
      storeAuthStateInCookie: false,
    },
  };
}

export const msalConfig: Configuration = buildMsalConfig();

export const API_SCOPES: string[] = [config.entra.apiScope];

let msalInstance: PublicClientApplication | null = null;

export function getMsalInstance(): PublicClientApplication {
  if (!msalInstance) {
    msalInstance = new PublicClientApplication(msalConfig);
  }
  return msalInstance;
}
