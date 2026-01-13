// Popup script - handles UI interactions

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const mainView = document.getElementById('main-view');
  const settingsView = document.getElementById('settings-view');
  const summarizeBtn = document.getElementById('summarize-btn');
  const settingsBtn = document.getElementById('settings-btn');
  const backBtn = document.getElementById('back-btn');
  const copyBtn = document.getElementById('copy-btn');
  const regenerateBtn = document.getElementById('regenerate-btn');
  const retryBtn = document.getElementById('retry-btn');
  const restoreBtn = document.getElementById('restore-btn');
  const promptInput = document.getElementById('prompt-input');
  const loadingEl = document.getElementById('loading');
  const resultEl = document.getElementById('result');
  const errorEl = document.getElementById('error');
  const summaryContent = document.getElementById('summary-content');
  const errorMessage = document.getElementById('error-message');

  let lastContent = null;
  let lastTitle = null;

  // Load saved prompt
  chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
    promptInput.value = response.prompt;
  });

  // Settings navigation
  settingsBtn.addEventListener('click', () => {
    mainView.classList.add('hidden');
    settingsView.classList.remove('hidden');
  });

  backBtn.addEventListener('click', () => {
    settingsView.classList.add('hidden');
    mainView.classList.remove('hidden');
    // Save prompt when leaving settings
    chrome.runtime.sendMessage({
      action: 'saveSettings',
      prompt: promptInput.value
    });
  });

  // Restore default prompt
  restoreBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'getDefaultPrompt' }, (response) => {
      promptInput.value = response.prompt;
    });
  });

  // Summarize
  summarizeBtn.addEventListener('click', () => summarize());
  regenerateBtn.addEventListener('click', () => summarize());
  retryBtn.addEventListener('click', () => summarize());

  async function summarize() {
    showLoading();

    try {
      // Get current tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      // Inject Readability and content script
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['lib/Readability.js']
      });

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['scripts/content.js']
      });

      const extracted = results[0]?.result;

      if (!extracted || !extracted.content) {
        throw new Error('Could not extract content from this page');
      }

      lastContent = extracted.content;
      lastTitle = extracted.title;

      // Send to background for summarization
      chrome.runtime.sendMessage(
        {
          action: 'summarize',
          content: lastContent,
          title: lastTitle
        },
        (response) => {
          if (response.success) {
            showResult(response.summary);
          } else {
            showError(response.error);
          }
        }
      );
    } catch (error) {
      showError(error.message);
    }
  }

  // Copy to clipboard
  copyBtn.addEventListener('click', async () => {
    const text = summaryContent.textContent;
    await navigator.clipboard.writeText(text);

    // Visual feedback
    const originalText = copyBtn.innerHTML;
    copyBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"></path></svg> Copied!';
    setTimeout(() => {
      copyBtn.innerHTML = originalText;
    }, 1500);
  });

  // UI State helpers
  function showLoading() {
    summarizeBtn.classList.add('hidden');
    loadingEl.classList.remove('hidden');
    resultEl.classList.add('hidden');
    errorEl.classList.add('hidden');
  }

  function showResult(summary) {
    loadingEl.classList.add('hidden');
    resultEl.classList.remove('hidden');
    summaryContent.textContent = summary;
  }

  function showError(message) {
    loadingEl.classList.add('hidden');
    summarizeBtn.classList.remove('hidden');
    errorEl.classList.remove('hidden');
    errorMessage.textContent = message;
  }
});
