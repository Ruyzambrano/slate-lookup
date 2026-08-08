function extractLinkedInCompanyName() {
  const mainHeader = document.querySelector('main h1, section h1');
  if (mainHeader && mainHeader.textContent.trim()) {
    return cleanCompanyName(mainHeader.textContent);
  }

  const match = window.location.pathname.match(/\/company\/([^/]+)/);
  if (match && match[1]) {
    const rawSlug = match[1].trim();

    if (/^\d+$/.test(rawSlug)) {
      return null;
    }

    return cleanCompanyName(rawSlug.replace(/-/g, ' '));
  }

  return null;
}

function cleanCompanyName(rawName) {
  return rawName
    .replace(/\s*\(.*\)/g, '')   // remove parentheticals
    .replace(/\s*\|\s*.*/g, '')  // remove pipe descriptors, e.g. "Acme | Hiring"
    .trim();
}

function injectLookupButton() {
  if (document.getElementById('slate-lookup-btn')) return; // don't duplicate

  const header = document.querySelector('main h1, section h1');
  if (!header) return;

  const button = document.createElement('button');
  button.id = 'slate-lookup-btn';
  button.textContent = '🔍 Slate Lookup';
  button.style.marginLeft = '8px';
  button.style.cursor = 'pointer';
  button.style.fontSize = '13px';
  button.style.padding = '4px 10px';
  button.style.borderRadius = '4px';
  button.style.border = '1px solid #ccc';
  button.style.background = '#fff';

  button.addEventListener('click', () => {
    const companyName = extractLinkedInCompanyName();
    if (companyName) {
      chrome.runtime.sendMessage({ type: 'SLATE_LOOKUP_REQUEST', companyName });
    }
  });

  header.insertAdjacentElement('afterend', button);
}

const observer = new MutationObserver(() => injectLookupButton());
observer.observe(document.body, { childList: true, subtree: true });

injectLookupButton();