// @ts-check
/**
 * Custom configuration
 * (sails.config.custom)
 *
 * The ONLY place in the backend that reads process.env. Everything else reads
 * sails.config.custom.*.
 */

/**
 * @param {string} name
 * @param {string} [fallback]
 * @returns {string}
 */
function readString(name, fallback = '') {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  return raw.trim();
}

/**
 * Parses a boolean env var. Returns undefined when not set.
 * @param {string} name
 * @returns {boolean | undefined}
 */
function readBoolean(name) {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') {
    return undefined;
  }
  const value = raw.trim().toLowerCase();
  if (value === 'true' || value === '1' || value === 'yes') {
    return true;
  }
  if (value === 'false' || value === '0' || value === 'no') {
    return false;
  }
  throw new Error(`${name} must be "true" or "false"`);
}

const tenantId = readString('ENTRA_TENANT_ID');
const apiClientId = readString('ENTRA_API_CLIENT_ID