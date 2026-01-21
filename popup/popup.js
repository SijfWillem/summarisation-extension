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
  const typingCursor = document.getElementById('typing-cursor');
  const loadingStatus = document.getElementById('loading-status');

  let lastContent = null;
  let lastTitle = null;

  // Load saved prompt
  chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('Failed to get settings:', chrome.runtime.lastError.message);
      return;
    }
    if (response && response.prompt) {
      promptInput.value = response.prompt;
    }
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
      if (chrome.runtime.lastError) {
        console.error('Failed to get default prompt:', chrome.runtime.lastError.message);
        return;
      }
      if (response && response.prompt) {
        promptInput.value = response.prompt;
      }
    });
  });

  // Summarize
  summarizeBtn.addEventListener('click', () => summarize());
  regenerateBtn.addEventListener('click', () => {
    if (lastContent && lastTitle) {
      showLoading('Regenerating...');
      summaryContent.textContent = '';

      chrome.runtime.sendMessage({
        action: 'summarizeStream',
        content: lastContent,
        title: lastTitle
      });

      showStreamingResult();
    } else {
      summarize();
    }
  });
  retryBtn.addEventListener('click', () => summarize());

  async function summarize() {
    // Prevent double-clicks
    summarizeBtn.disabled = true;
    showLoading('Extracting content...');
    summaryContent.textContent = '';

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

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

      if (extracted.content.length < 100) {
        throw new Error('Page has too little content to summarize');
      }

      lastContent = extracted.content;
      lastTitle = extracted.title;

      showLoading('Connecting to Ollama...');

      // Start streaming
      chrome.runtime.sendMessage({
        action: 'summarizeStream',
        content: lastContent,
        title: lastTitle
      });

      showLoading('Generating summary...');
      showStreamingResult();

    } catch (error) {
      showError(error.message);
    }
  }

  // Listen for streaming messages
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'streamChunk') {
      appendChunk(message.chunk);
    } else if (message.action === 'streamComplete') {
      hideTypingCursor();
    } else if (message.action === 'streamError') {
      showError(message.error);
    }
  });

  function showStreamingResult() {
    loadingEl.classList.add('hidden');
    resultEl.classList.remove('hidden');
    typingCursor.classList.remove('hidden');
  }

  function appendChunk(chunk) {
    summaryContent.textContent += chunk;
    summaryContent.scrollTop = summaryContent.scrollHeight;
  }

  function hideTypingCursor() {
    typingCursor.classList.add('hidden');
  }

  // Copy to clipboard
  copyBtn.addEventListener('click', async () => {
    const text = summaryContent.textContent;
    const originalText = copyBtn.innerHTML;

    try {
      await navigator.clipboard.writeText(text);
      // Visual feedback
      copyBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"></path></svg> Copied!';
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      copyBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"></path></svg> Failed';
    }

    setTimeout(() => {
      copyBtn.innerHTML = originalText;
    }, 1500);
  });

  // UI State helpers
  function showLoading(status = 'Summarizing...') {
    summarizeBtn.classList.add('hidden');
    loadingEl.classList.remove('hidden');
    resultEl.classList.add('hidden');
    errorEl.classList.add('hidden');
    loadingStatus.textContent = status;
  }

  function showResult(summary) {
    loadingEl.classList.add('hidden');
    resultEl.classList.remove('hidden');
    summaryContent.textContent = summary;
  }

  function formatError(message) {
    // Add actionable hints for common errors
    if (message.includes('not running')) {
      return {
        message: 'Ollama is not running',
        hint: 'Run this command in your terminal:',
        command: 'ollama serve'
      };
    }
    if (message.includes('not installed')) {
      const modelMatch = message.match(/Run: (.+)/);
      return {
        message: 'Model not installed',
        hint: 'Run this command to install:',
        command: modelMatch ? modelMatch[1] : 'ollama pull llama3.2:3b'
      };
    }
    return { message, hint: null, command: null };
  }

  function showError(message) {
    loadingEl.classList.add('hidden');
    summarizeBtn.classList.remove('hidden');
    summarizeBtn.disabled = false;  // Re-enable button
    errorEl.classList.remove('hidden');

    const formatted = formatError(message);

    let html = `<p class="error-text">${formatted.message}</p>`;
    if (formatted.hint && formatted.command) {
      html += `
        <p class="error-hint">${formatted.hint}</p>
        <code class="error-command">${formatted.command}</code>
      `;
    }

    errorMessage.innerHTML = html;
  }
});
