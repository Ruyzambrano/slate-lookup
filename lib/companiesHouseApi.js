import { fetchWithCache } from './cacheManager.js';
import { getApiKey } from './auth.js';

const BASE_URL = 'https://api.company-information.service.gov.uk';

async function authorisedFetch(path) {
  const apiKey = await getApiKey();
  if (!apiKey) {
    const err = new Error('No API key configured');
    err.status = 401;
    throw err;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { Authorization: 'Basic ' + btoa(apiKey + ':') }
  });

  if (!response.ok) {
    const err = new Error(`Companies House API error: ${response.status}`);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export function searchCompanies(query) {
  return fetchWithCache(
    `search:${query}`,
    () => authorisedFetch(`/search/companies?q=${encodeURIComponent(query)}`),
    { ttlMs: 60 * 60 * 1000 } // 1 hour, search results shift less predictably
  );
}

export function getCompanyProfile(companyNumber) {
  return fetchWithCache(`profile:${companyNumber}`, () => authorisedFetch(`/company/${companyNumber}`));
}

export function getOfficers(companyNumber) {
  return fetchWithCache(`officers:${companyNumber}`, () => authorisedFetch(`/company/${companyNumber}/officers`));
}

export function getPscs(companyNumber) {
  return fetchWithCache(
    `pscs:${companyNumber}`,
    () => authorisedFetch(`/company/${companyNumber}/persons-with-significant-control`)
  );
}