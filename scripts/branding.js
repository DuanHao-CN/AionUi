const fs = require('fs');
const path = require('path');

const BRANDING_CONFIG_FILE = path.resolve(__dirname, '..', 'branding.config.json');

function loadBranding() {
  const raw = fs.readFileSync(BRANDING_CONFIG_FILE, 'utf8');
  const branding = JSON.parse(raw);
  const repositorySlug = `${branding.repository.owner}/${branding.repository.name}`;
  const repositoryUrl = `https://github.com/${repositorySlug}`;
  const protocolSchemes = Array.from(
    new Set([branding.build.protocolScheme, ...(branding.build.legacyProtocolSchemes || [])])
  );

  return {
    ...branding,
    repositorySlug,
    repositoryUrl,
    protocolSchemes,
    getRepositoryUrl(pathname = '') {
      return pathname ? `${repositoryUrl}/${String(pathname).replace(/^\/+/, '')}` : repositoryUrl;
    },
    getRepositoryWikiUrl(page = '') {
      return page ? `${repositoryUrl}/wiki/${String(page).replace(/^\/+/, '')}` : `${repositoryUrl}/wiki`;
    },
    getRepositoryDiscussionUrl(id) {
      return `${repositoryUrl}/discussions/${id}`;
    },
    getReleasesUrl() {
      return `${repositoryUrl}/releases`;
    },
    getIssuesUrl() {
      return `${repositoryUrl}/issues`;
    },
  };
}

module.exports = {
  BRANDING_CONFIG_FILE,
  loadBranding,
};
