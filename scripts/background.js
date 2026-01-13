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
