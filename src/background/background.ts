// background.ts
chrome.runtime.onInstalled.addListener(() => {
  console.log('Autofill AI installed');
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'LLM_CLASSIFY') {
    // optional: forward to your server or call LLM here (if allowed in background)
    // For MVP, the popup will call LLM directly.
    sendResponse({ ok: true });
  }
});
