chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === 'SLATE_LOOKUP_REQUEST' && sender.tab) {
    chrome.storage.session.set({ pendingLookup: message.companyName });
    chrome.sidePanel.open({ tabId: sender.tab.id });
  }
});