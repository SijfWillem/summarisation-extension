// Background service worker - handles Ollama API calls and settings

// Import config (works in service worker context)
const CONFIG = {
  OLLAMA_API: 'http://localhost:11434/api/generate',
  OLLAMA_HEALTH_URL: 'http://localhost:11434/api/tags',
  DEFAULT_MODEL: 'llama3.2:3b',
  MAX_CONTENT_LENGTH: 15000,
  REQUEST_TIMEOUT_MS: 60000,
  MIN_CONTENT_LENGTH: 100,
  DEFAULT_PROMPT: `Summarize the following content in 3-5 concise bullet points.
Focus on key takeaways and actionable insights:

{content}`
};

// Initialize default settings
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['prompt', 'model'], (result) => {
    if (!result.prompt) {
      chrome.storage.local.set({ prompt: CONFIG.DEFAULT_PROMPT });
    }
    if (!result.model) {
      chrome.storage.local.set({ model: CONFIG.DEFAULT_MODEL });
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
        prompt: result.prompt || CONFIG.DEFAULT_PROMPT,
        model: result.model || CONFIG.DEFAULT_MODEL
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
    sendResponse({ prompt: CONFIG.DEFAULT_PROMPT });
    return false;
  }
});

async function handleSummarize(content, title) {
  // Get settings
  const settings = await chrome.storage.local.get(['prompt', 'model']);
  const promptTemplate = settings.prompt || CONFIG.DEFAULT_PROMPT;
  const model = settings.model || CONFIG.DEFAULT_MODEL;

  // Truncate content if too long
  let truncatedContent = content;
  if (content.length > CONFIG.MAX_CONTENT_LENGTH) {
    truncatedContent = content.substring(0, CONFIG.MAX_CONTENT_LENGTH) + '\n\n[Content truncated...]';
  }

  // Build prompt
  const prompt = promptTemplate.replace('{content}', truncatedContent);

  // Check if Ollama is running
  try {
    const healthCheck = await fetch(CONFIG.OLLAMA_HEALTH_URL, {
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
    const response = await fetch(CONFIG.OLLAMA_API, {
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

// Export for testing (no-op in browser)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { handleSummarize, CONFIG };
}
