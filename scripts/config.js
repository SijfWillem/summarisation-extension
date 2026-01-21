// Shared configuration constants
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

// For use in both background.js and tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
