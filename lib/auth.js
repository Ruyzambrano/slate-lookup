const STORAGE_KEY = 'chApiKey';
const TEST_COMPANY_NUMBER = '00000006';

export async function saveApiKey(apiKey) {
  await chrome.storage.local.set({ [STORAGE_KEY]: apiKey.trim() });
}

export async function getApiKey() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || null;
}

export async function validateApiKey(apiKey) {
  const authHeader = 'Basic ' + btoa(apiKey.trim() + ':');

  try {
    const response = await fetch(
      `https://api.company-information.service.gov.uk/company/${TEST_COMPANY_NUMBER}`,
      { headers: { Authorization: authHeader } }
    );

    if (response.status === 200) {
      const data = await response.json();
      return { valid: true, companyName: data.company_name };
    }
    if (response.status === 401) {
      return { valid: false, error: 'Invalid API key. Please check your credentials.' };
    }
    return { valid: false, error: `Validation returned status ${response.status}` };
  } catch (err) {
    return { valid: false, error: 'Network error during validation check.' };
  }
}