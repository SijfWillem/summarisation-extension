// Tests for background.js message handlers
const CONFIG = require('../scripts/config.js');

describe('background.js message handlers', () => {
  beforeEach(() => {
    // Reset modules to get fresh handler registration
    jest.resetModules();

    // Clear any existing listeners
    chrome.runtime.onMessage.clearListeners();
    chrome.runtime.onInstalled.clearListeners();

    // Load background script - this registers the message handler
    require('../scripts/background.js');
  });

  describe('getSettings action', () => {
    test('returns default settings when storage is empty', (done) => {
      const sendResponse = jest.fn((response) => {
        expect(response.prompt).toBe(CONFIG.DEFAULT_PROMPT);
        expect(response.model).toBe(CONFIG.DEFAULT_MODEL);
        done();
      });

      // Call the registered listeners
      chrome.runtime.onMessage.callListeners(
        { action: 'getSettings' },
        {},
        sendResponse
      );
    });

    test('returns saved settings from storage', (done) => {
      const customPrompt = 'Custom prompt: {content}';
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ prompt: customPrompt, model: 'llama3.2:3b' });
      });

      const sendResponse = jest.fn((response) => {
        expect(response.prompt).toBe(customPrompt);
        expect(response.model).toBe('llama3.2:3b');
        done();
      });

      chrome.runtime.onMessage.callListeners(
        { action: 'getSettings' },
        {},
        sendResponse
      );
    });
  });

  describe('saveSettings action', () => {
    test('saves prompt to storage', (done) => {
      const newPrompt = 'New prompt: {content}';

      const sendResponse = jest.fn((response) => {
        expect(response.success).toBe(true);
        expect(chrome.storage.local.set).toHaveBeenCalledWith(
          { prompt: newPrompt },
          expect.any(Function)
        );
        done();
      });

      chrome.runtime.onMessage.callListeners(
        { action: 'saveSettings', prompt: newPrompt },
        {},
        sendResponse
      );
    });
  });

  describe('getDefaultPrompt action', () => {
    test('returns default prompt synchronously', () => {
      const sendResponse = jest.fn();

      chrome.runtime.onMessage.callListeners(
        { action: 'getDefaultPrompt' },
        {},
        sendResponse
      );

      expect(sendResponse).toHaveBeenCalledWith({
        prompt: CONFIG.DEFAULT_PROMPT
      });
    });
  });
});
