import brandingSource from '../../../branding.config.json';
import { isPlainObject } from './i18n';

export type BrandConfig = typeof brandingSource;

export const BRANDING: Readonly<BrandConfig> = Object.freeze(brandingSource);

export const APP_BRAND_NAME = BRANDING.appName;
export const APP_ASSISTANT_NAME = BRANDING.assistantName;
export const APP_CLI_NAME = `${APP_BRAND_NAME} CLI`;
export const APP_EXECUTABLE_NAME = BRANDING.build.executableName;
export const APP_SUPPORT_EMAIL = BRANDING.supportEmail;
export const APP_OFFICIAL_WEBSITE_URL = BRANDING.website;
export const APP_PROTOCOL_SCHEME = BRANDING.build.protocolScheme;
export const APP_PROTOCOL_SCHEMES = Object.freeze(
  Array.from(new Set([APP_PROTOCOL_SCHEME, ...(BRANDING.build.legacyProtocolSchemes ?? [])]))
);
export const APP_PROTOCOL_NAME = BRANDING.build.protocolName;
export const APP_REPOSITORY_SLUG = `${BRANDING.repository.owner}/${BRANDING.repository.name}`;
export const APP_REPOSITORY_URL = `https://github.com/${APP_REPOSITORY_SLUG}`;
export const APP_REPOSITORY_WIKI_URL = `${APP_REPOSITORY_URL}/wiki`;
export const APP_REPOSITORY_RELEASES_URL = `${APP_REPOSITORY_URL}/releases`;
export const APP_REPOSITORY_ISSUES_URL = `${APP_REPOSITORY_URL}/issues`;
export const BRANDING_I18N_VARIABLES = Object.freeze({
  appName: APP_BRAND_NAME,
  assistantName: APP_ASSISTANT_NAME,
  cliName: APP_CLI_NAME,
});

const LEGACY_NAME_REPLACEMENTS = [
  ['AionCLI', APP_CLI_NAME],
  ['Aion CLI', APP_CLI_NAME],
  [BRANDING.legacyNames.uppercaseAppName, APP_BRAND_NAME],
  [BRANDING.legacyNames.appName, APP_BRAND_NAME],
] as const;
const APP_PROTOCOL_PREFIXES = APP_PROTOCOL_SCHEMES.map((scheme) => `${scheme}://`);

export const getRepositoryUrl = (pathname = ''): string => {
  return pathname ? `${APP_REPOSITORY_URL}/${pathname.replace(/^\/+/, '')}` : APP_REPOSITORY_URL;
};

export const getRepositoryWikiUrl = (page = ''): string => {
  return page ? `${APP_REPOSITORY_WIKI_URL}/${page.replace(/^\/+/, '')}` : APP_REPOSITORY_WIKI_URL;
};

export const getRepositoryDiscussionUrl = (id: number | string): string => {
  return `${APP_REPOSITORY_URL}/discussions/${id}`;
};

export const isAppProtocolUrl = (value: string): boolean => {
  return APP_PROTOCOL_PREFIXES.some((prefix) => value.startsWith(prefix));
};

export const findAppProtocolUrlInArgs = (argv: readonly string[]): string | null => {
  return argv.find((arg) => isAppProtocolUrl(arg)) || null;
};

export const applyBrandingToText = (value: string): string => {
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }

  return LEGACY_NAME_REPLACEMENTS.reduce((current, [legacyName, replacement]) => {
    return current.replaceAll(legacyName, replacement);
  }, value);
};

const applyBrandingToValue = (value: unknown): unknown => {
  if (typeof value === 'string') {
    return applyBrandingToText(value);
  }

  if (Array.isArray(value)) {
    return value.map(applyBrandingToValue);
  }

  if (isPlainObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, applyBrandingToValue(child)]));
  }

  return value;
};

export const applyBrandingToResourceBundle = <T extends Record<string, unknown>>(bundle: T): T => {
  return applyBrandingToValue(bundle) as T;
};
