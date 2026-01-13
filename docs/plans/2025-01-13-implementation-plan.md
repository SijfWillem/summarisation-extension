# Page Summarizer Chrome Extension - Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a Chrome extension that summarizes web pages using local Ollama with customizable prompts.

**Architecture:** Manifest V3 extension with popup UI, content script for page extraction (Readability.js), and service worker for Ollama API communication. All processing happens locally.

**Tech Stack:** Chrome Extension Manifest V3, Vanilla JS, Mozilla Readability.js, Ollama API

---

## Task 1: Project Setup & Manifest

**Files:**
- Create: `manifest.json`
- Create: `icons/icon16.png`
- Create: `icons/icon48.png`
- Create: `icons/icon128.png`

**Step 1: Create manifest.json**

```json
{
  "manifest_version": 3,
  "name": "Page Summarizer",
  "version": "1.0.0",
  "description": "Summarize any page using local AI (Ollama)",
  "permissions": [
    "activeTab",
    "storage",
    "scripting"
  ],
  "host_permissions": [
    "http://localhost:11434/*"
  ],
  "action": {
    "default_popup": "popup/popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "background": {
    "service_worker": "scripts/background.js"
  },
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

**Step 2: Create placeholder icons**

Create simple colored square icons (can be replaced with better icons later):
- 16x16, 48x48, 128x128 PNG files

**Step 3: Verify structure**

```
page-summarizer/
├── manifest.json
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

**Step 4: Commit**

```bash
git add manifest.json icons/
git commit -m "feat: add manifest and icons for chrome extension"
```

---

## Task 2: Popup HTML & CSS

**Files:**
- Create: `popup/popup.html`
- Create: `popup/popup.css`

**Step 1: Create popup.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Page Summarizer</title>
  <link rel="stylesheet" href="popup.css">
</head>
<body>
  <div class="container">
    <header>
      <h1>Page Summarizer</h1>
      <button id="settings-btn" class="icon-btn" title="Settings">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path>
        </svg>
      </button>
    </header>

    <main id="main-view">
      <button id="summarize-btn" class="primary-btn">Summarize Page</button>

      <div id="loading" class="hidden">
        <div class="spinner"></div>
        <p>Summarizing...</p>
      </div>

      <div id="result" class="hidden">
        <div id="summary-content"></div>
        <div class="actions">
          <button id="copy-btn" class="action-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            Copy
          </button>
          <button id="regenerate-btn" class="action-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 4v6h-6M1 20v-6h6"></path>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
            Regenerate
          </button>
        </div>
      </div>

      <div id="error" class="hidden">
        <p id="error-message"></p>
        <button id="retry-btn" class="action-btn">Try Again</button>
      </div>
    </main>

    <div id="settings-view" class="hidden">
      <div class="settings-header">
        <button id="back-btn" class="icon-btn" title="Back">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7"></path>
          </svg>
        </button>
        <h2>Settings</h2>
      </div>
      <div class="settings-content">
        <label for="prompt-input">Prompt Template</label>
        <textarea id="prompt-input" rows="6" placeholder="Enter your prompt..."></textarea>
        <p class="hint">Use {content} as placeholder for page content</p>
        <button id="restore-btn" class="text-btn">Restore Default</button>
      </div>
    </div>
  </div>

  <script src="popup.js"></script>
</body>
</html>
```

**Step 2: Create popup.css**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  width: 360px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  color: #1a1a1a;
  background: #ffffff;
}

.container {
  padding: 16px;
}

/* Header */
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e5e5e5;
}

h1 {
  font-size: 16px;
  font-weight: 600;
}

h2 {
  font-size: 15px;
  font-weight: 600;
}

/* Buttons */
.icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 6px;
  border-radius: 6px;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover {
  background: #f0f0f0;
  color: #1a1a1a;
}

.primary-btn {
  width: 100%;
  padding: 12px 16px;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.primary-btn:hover {
  background: #1d4ed8;
}

.primary-btn:disabled {
  background: #93c5fd;
  cursor: not-allowed;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: #f5f5f5;
  border: 1px solid #e5e5e5;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover {
  background: #ebebeb;
  border-color: #d5d5d5;
}

.text-btn {
  background: none;
  border: none;
  color: #2563eb;
  font-size: 13px;
  cursor: pointer;
  padding: 4px 0;
}

.text-btn:hover {
  text-decoration: underline;
}

/* Loading */
#loading {
  text-align: center;
  padding: 32px 0;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5e5e5;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 12px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

#loading p {
  color: #666;
}

/* Result */
#result {
  margin-top: 16px;
}

#summary-content {
  background: #f9fafb;
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
  max-height: 300px;
  overflow-y: auto;
  line-height: 1.5;
  white-space: pre-wrap;
}

.actions {
  display: flex;
  gap: 8px;
}

/* Error */
#error {
  margin-top: 16px;
  padding: 12px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
}

#error-message {
  color: #dc2626;
  margin-bottom: 8px;
}

/* Settings */
.settings-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.settings-content label {
  display: block;
  font-weight: 500;
  margin-bottom: 8px;
}

#prompt-input {
  width: 100%;
  padding: 10px;
  border: 1px solid #e5e5e5;
  border-radius: 6px;
  font-family: inherit;
  font-size: 13px;
  resize: vertical;
  min-height: 120px;
}

#prompt-input:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
}

.hint {
  font-size: 12px;
  color: #666;
  margin: 8px 0;
}

/* Utility */
.hidden {
  display: none !important;
}
```

**Step 3: Commit**

```bash
git add popup/
git commit -m "feat: add popup HTML and CSS"
```

---

## Task 3: Add Readability.js Library

**Files:**
- Create: `lib/Readability.js`

**Step 1: Download Readability.js**

Get Mozilla's Readability.js from: https://github.com/phamann/readability/blob/master/Readability.js

Or use a CDN-hosted version. The file is ~30KB.

**Step 2: Commit**

```bash
git add lib/
git commit -m "feat: add Readability.js library for content extraction"
```

---

## Task 4: Content Script for Page Extraction

**Files:**
- Create: `scripts/content.js`

**Step 1: Create content.js**

```javascript
// Content script - extracts main content from the page using Readability

(function() {
  // Clone the document to avoid modifying the original
  const documentClone = document.cloneNode(true);

  // Try to use Readability for smart extraction
  if (typeof Readability !== 'undefined') {
    try {
      const reader = new Readability(documentClone);
      const article = reader.parse();

      if (article && article.textContent) {
        return {
          success: true,
          title: article.title || document.title,
          content: article.textContent.trim(),
          excerpt: article.excerpt || ''
        };
      }
    } catch (e) {
      console.error('Readability failed:', e);
    }
  }

  // Fallback: get body text
  const bodyText = document.body.innerText || document.body.textContent || '';

  return {
    success: true,
    title: document.title,
    content: bodyText.trim(),
    excerpt: ''
  };
})();
```

**Step 2: Commit**

```bash
git add scripts/content.js
git commit -m "feat: add content script for page extraction"
```

---

## Task 5: Background Service Worker

**Files:**
- Create: `scripts/background.js`

**Step 1: Create background.js**

```javascript
// Background service worker - handles Ollama API calls and settings

const DEFAULT_PROMPT = `Summarize the following content in 3-5 concise bullet points.
Focus on key takeaways and actionable insights:

{content}`;

const DEFAULT_MODEL = 'llama3.2:3b';
const OLLAMA_API = 'http://localhost:11434/api/generate';
const MAX_CONTENT_LENGTH = 15000; // ~4000 words

// Initialize default settings
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['prompt', 'model'], (result) => {
    if (!result.prompt) {
      chrome.storage.local.set({ prompt: DEFAULT_PROMPT });
    }
    if (!result.model) {
      chrome.storage.local.set({ model: DEFAULT_MODEL });
    }
  });
});

// Handle messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'summarize') {
    handleSummarize(request.content, request.title)
      .then(sendResponse)
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  if (request.action === 'getSettings') {
    chrome.storage.local.get(['prompt', 'model'], (result) => {
      sendResponse({
        prompt: result.prompt || DEFAULT_PROMPT,
        model: result.model || DEFAULT_MODEL
      });
    });
    return true;
  }

  if (request.action === 'saveSettings') {
    chrome.storage.local.set({ prompt: request.prompt }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === 'getDefaultPrompt') {
    sendResponse({ prompt: DEFAULT_PROMPT });
    return false;
  }
});

async function handleSummarize(content, title) {
  // Get settings
  const settings = await chrome.storage.local.get(['prompt', 'model']);
  const promptTemplate = settings.prompt || DEFAULT_PROMPT;
  const model = settings.model || DEFAULT_MODEL;

  // Truncate content if too long
  let truncatedContent = content;
  if (content.length > MAX_CONTENT_LENGTH) {
    truncatedContent = content.substring(0, MAX_CONTENT_LENGTH) + '\n\n[Content truncated...]';
  }

  // Build prompt
  const prompt = promptTemplate.replace('{content}', truncatedContent);

  // Check if Ollama is running
  try {
    const healthCheck = await fetch('http://localhost:11434/api/tags', {
      method: 'GET'
    });
    if (!healthCheck.ok) {
      throw new Error('Ollama is not responding');
    }
  } catch (e) {
    throw new Error('Ollama is not running. Please start Ollama and try again.');
  }

  // Call Ollama API
  try {
    const response = await fetch(OLLAMA_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: model,
        prompt: prompt,
        stream: false
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (errorData.error && errorData.error.includes('not found')) {
        throw new Error(`Model "${model}" not installed. Run: ollama pull ${model}`);
      }
      throw new Error('Failed to generate summary');
    }

    const data = await response.json();
    return {
      success: true,
      summary: data.response
    };
  } catch (e) {
    if (e.message.includes('not installed') || e.message.includes('not running')) {
      throw e;
    }
    throw new Error('Failed to connect to Ollama. Is it running?');
  }
}
```

**Step 2: Commit**

```bash
git add scripts/background.js
git commit -m "feat: add background service worker for Ollama integration"
```

---

## Task 6: Popup JavaScript Logic

**Files:**
- Create: `popup/popup.js`

**Step 1: Create popup.js**

```javascript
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
```

**Step 2: Commit**

```bash
git add popup/popup.js
git commit -m "feat: add popup JavaScript logic"
```

---

## Task 7: Test & Polish

**Step 1: Load extension in Chrome**

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the `page-summarizer` folder

**Step 2: Test basic flow**

1. Navigate to any article/newsletter page
2. Click extension icon
3. Click "Summarize Page"
4. Verify summary appears (or appropriate error if Ollama not running)

**Step 3: Test settings**

1. Click settings gear
2. Modify prompt
3. Go back and summarize again
4. Verify new prompt is used

**Step 4: Test error states**

1. Stop Ollama → verify "Ollama not running" error
2. Use non-existent model → verify "Model not installed" error

**Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete page summarizer extension v1.0"
```

---

## Summary

| Task | Description | Files |
|------|-------------|-------|
| 1 | Project setup & manifest | manifest.json, icons/ |
| 2 | Popup HTML & CSS | popup/popup.html, popup/popup.css |
| 3 | Readability.js library | lib/Readability.js |
| 4 | Content extraction script | scripts/content.js |
| 5 | Background service worker | scripts/background.js |
| 6 | Popup JavaScript | popup/popup.js |
| 7 | Testing & polish | Manual testing |
