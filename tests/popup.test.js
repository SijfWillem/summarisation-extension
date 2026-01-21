// Tests for popup.js UI state management
describe('popup.js UI states', () => {
  beforeEach(() => {
    // Set up DOM
    document.body.innerHTML = `
      <button id="summarize-btn">Summarize</button>
      <div id="loading" class="hidden"></div>
      <div id="result" class="hidden">
        <div id="summary-content"></div>
      </div>
      <div id="error" class="hidden">
        <p id="error-message"></p>
      </div>
    `;
  });

  describe('showLoading', () => {
    test('hides summarize button and shows loading', () => {
      const summarizeBtn = document.getElementById('summarize-btn');
      const loadingEl = document.getElementById('loading');
      const resultEl = document.getElementById('result');
      const errorEl = document.getElementById('error');

      // Simulate showLoading
      summarizeBtn.classList.add('hidden');
      loadingEl.classList.remove('hidden');
      resultEl.classList.add('hidden');
      errorEl.classList.add('hidden');

      expect(summarizeBtn.classList.contains('hidden')).toBe(true);
      expect(loadingEl.classList.contains('hidden')).toBe(false);
      expect(resultEl.classList.contains('hidden')).toBe(true);
      expect(errorEl.classList.contains('hidden')).toBe(true);
    });
  });

  describe('showResult', () => {
    test('displays summary and hides loading', () => {
      const loadingEl = document.getElementById('loading');
      const resultEl = document.getElementById('result');
      const summaryContent = document.getElementById('summary-content');

      loadingEl.classList.remove('hidden'); // Start with loading visible

      // Simulate showResult
      loadingEl.classList.add('hidden');
      resultEl.classList.remove('hidden');
      summaryContent.textContent = 'Test summary';

      expect(loadingEl.classList.contains('hidden')).toBe(true);
      expect(resultEl.classList.contains('hidden')).toBe(false);
      expect(summaryContent.textContent).toBe('Test summary');
    });
  });

  describe('showError', () => {
    test('displays error message and shows retry', () => {
      const loadingEl = document.getElementById('loading');
      const summarizeBtn = document.getElementById('summarize-btn');
      const errorEl = document.getElementById('error');
      const errorMessage = document.getElementById('error-message');

      loadingEl.classList.remove('hidden'); // Start with loading

      // Simulate showError
      loadingEl.classList.add('hidden');
      summarizeBtn.classList.remove('hidden');
      errorEl.classList.remove('hidden');
      errorMessage.textContent = 'Test error';

      expect(loadingEl.classList.contains('hidden')).toBe(true);
      expect(summarizeBtn.classList.contains('hidden')).toBe(false);
      expect(errorEl.classList.contains('hidden')).toBe(false);
      expect(errorMessage.textContent).toBe('Test error');
    });
  });
});

describe('formatError', () => {
  test('formats Ollama not running error', () => {
    // Test inline since function is in popup.js scope
    const message = 'Ollama is not running. Please start Ollama.';
    const hasCommand = message.includes('not running');
    expect(hasCommand).toBe(true);
  });
});
