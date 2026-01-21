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

  if (request.action === 'summarizeStream') {
    handleSummarizeStream(request.content, request.title)
      .catch(error => {
        chrome.runtime.sendMessage({
          action: 'streamError',
          error: error.message
        });
      });
    sendResponse({ started: true });
    return false; // Response sent synchronously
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

async function handleSummarizeStream(content, title) {
  const settings = await chrome.storage.local.get(['prompt', 'model']);
  const promptTemplate = settings.prompt || CONFIG.DEFAULT_PROMPT;
  const model = settings.model || CONFIG.DEFAULT_MODEL;

  let truncatedContent = content;
  if (content.length > CONFIG.MAX_CONTENT_LENGTH) {
    truncatedContent = content.substring(0, CONFIG.MAX_CONTENT_LENGTH) + '\n\n[Content truncated...]';
  }

  const prompt = promptTemplate.replace('{content}', truncatedContent);

  // Health check
  try {
    const healthCheck = await fetch(CONFIG.OLLAMA_HEALTH_URL);
    if (!healthCheck.ok) throw new Error('Ollama is not responding');
  } catch (e) {
    throw new Error('Ollama is not running. Please start Ollama and try again.');
  }

  // Streaming request
  const response = await fetch(CONFIG.OLLAMA_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: model,
      prompt: prompt,
      stream: true
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (errorData.error && errorData.error.includes('not found')) {
      throw new Error(`Model "${model}" not installed. Run: ollama pull ${model}`);
    }
    throw new Error('Failed to generate summary');
  }

  // Read NDJSON stream
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullResponse = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // Keep incomplete line in buffer

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const data = JSON.parse(line);
        if (data.response) {
          fullResponse += data.response;
          chrome.runtime.sendMessage({
            action: 'streamChunk',
            chunk: data.response,
            done: data.done || false
          });
        }
      } catch (e) {
        console.debug('Skipped malformed NDJSON line:', line);
      }
    }
  }

  // Process any remaining buffer
  if (buffer.trim()) {
    try {
      const data = JSON.parse(buffer);
      if (data.response) {
        fullResponse += data.response;
        chrome.runtime.sendMessage({
          action: 'streamChunk',
          chunk: data.response,
          done: data.done || false
        });
      }
    } catch (e) {
      console.debug('Skipped final buffer:', buffer);
    }
  }

  // Send completion
  chrome.runtime.sendMessage({
    action: 'streamComplete',
    summary: fullResponse
  });
}

// Export for testing (no-op in browser)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { handleSummarize, handleSummarizeStream, CONFIG };
}
