import { getApiKey, saveApiKey, validateApiKey } from '../lib/auth.js';
import { searchCompanies, getCompanyProfile, getOfficers, getPscs } from '../lib/companiesHouseApi.js';
import { getVerificationStatus } from '../lib/ecctaBadge.js';

const keySetupEl = document.getElementById('keySetup');
const mainEl = document.getElementById('main');
const keyStatusEl = document.getElementById('keyStatus');
const resultsEl = document.getElementById('results');

async function init() {
  const existingKey = await getApiKey();
  if (existingKey) {
    showMain();
    await checkPendingLookup();
  } else {
    keySetupEl.style.display = 'block';
  }
}

function showMain() {
  keySetupEl.style.display = 'none';
  mainEl.style.display = 'block';
}

document.getElementById('saveKeyBtn').addEventListener('click', async () => {
  const key = document.getElementById('apiKeyInput').value.trim();
  if (!key) return;

  keyStatusEl.textContent = 'Checking...';
  const result = await validateApiKey(key);

  if (result.valid) {
    await saveApiKey(key);
    keyStatusEl.textContent = '';
    showMain();
  } else {
    keyStatusEl.textContent = result.error;
  }
});

document.getElementById('searchBtn').addEventListener('click', () => {
  const query = document.getElementById('searchInput').value.trim();
  if (query) runSearch(query);
});

// Pick up a lookup triggered by the LinkedIn button, if there is one
async function checkPendingLookup() {
  const { pendingLookup } = await chrome.storage.session.get('pendingLookup');
  if (pendingLookup) {
    document.getElementById('searchInput').value = pendingLookup;
    await chrome.storage.session.remove('pendingLookup');
    runSearch(pendingLookup);
  }
}

async function runSearch(query) {
  resultsEl.innerHTML = 'Searching...';
  const { data, error } = await searchCompanies(query);

  if (error) {
    resultsEl.innerHTML = `<p>${error.message}</p>`;
    return;
  }

  const items = data.items || [];
  if (items.length === 0) {
    resultsEl.innerHTML = '<p>No matches found.</p>';
    return;
  }

  if (items.length === 1) {
    renderCompanyCard(items[0].company_number);
    return;
  }

  // Multiple matches: show a disambiguation picker
  resultsEl.innerHTML = '';
  items.slice(0, 5).forEach((item) => {
    const div = document.createElement('div');
    div.className = 'result-item';
    div.textContent = `${item.title} (${item.company_number}) — ${item.company_status}`;
    div.addEventListener('click', () => renderCompanyCard(item.company_number));
    resultsEl.appendChild(div);
  });
}

async function renderCompanyCard(companyNumber) {
  resultsEl.innerHTML = 'Loading...';

  const [profileRes, officersRes, pscsRes] = await Promise.all([
    getCompanyProfile(companyNumber),
    getOfficers(companyNumber),
    getPscs(companyNumber)
  ]);

  if (profileRes.error) {
    resultsEl.innerHTML = `<p>${profileRes.error.message}</p>`;
    return;
  }

  const profile = profileRes.data;
  const officers = officersRes.data?.items || [];
  const pscs = pscsRes.data?.items || [];

  const statusColor = profile.company_status === 'active' ? 'green' : 'red';

  let html = `
    <div class="card">
      <strong>${profile.company_name}</strong> (${profile.company_number})<br/>
      <span class="badge ${statusColor}">${profile.company_status}</span>
      <p>Incorporated: ${profile.date_of_creation || 'n/a'}</p>
  `;

  if (officers.length > 0) {
    html += '<p><strong>Officers</strong></p>';
    officers.forEach((officer) => {
      const badge = getVerificationStatus(officer);
      html += `<div>${officer.name} <span class="badge ${badge.color}">${badge.label}</span></div>`;
    });
  }

  if (pscs.length > 0) {
    html += '<p><strong>Persons with significant control</strong></p>';
    pscs.forEach((psc) => {
      const badge = getVerificationStatus(psc);
      html += `<div>${psc.name} <span class="badge ${badge.color}">${badge.label}</span></div>`;
    });
  }

  html += '</div>';
  resultsEl.innerHTML = html;
}

init();