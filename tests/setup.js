// Jest setup - Chrome API mocks
const chrome = require('jest-chrome');

// Assign chrome to global
Object.assign(global, { chrome });

// Mock chrome.storage.local
const mockStorage = {};
chrome.storage.local.get.mockImplementation((keys, callback) => {
  if (typeof keys === 'string') {
    keys = [keys];
  }
  const result = {};
  if (Array.isArray(keys)) {
    keys.forEach(key => {
      if (mockStorage[key] !== undefined) {
        result[key] = mockStorage[key];
      }
    });
  } else if (typeof keys === 'object') {
    Object.keys(keys).forEach(key => {
      result[key] = mockStorage[key] !== undefined ? mockStorage[key] : keys[key];
    });
  }
  if (callback) callback(result);
  return Promise.resolve(result);
});

chrome.storage.local.set.mockImplementation((items, callback) => {
  Object.assign(mockStorage, items);
  if (callback) callback();
  return Promise.resolve();
});

// Helper to reset storage between tests
global.resetMockStorage = () => {
  Object.keys(mockStorage).forEach(key => delete mockStorage[key]);
};

// Mock chrome.runtime.lastError
chrome.runtime.lastError = null;

// Mock fetch globally
global.fetch = jest.fn();

// Reset mocks before each test
beforeEach(() => {
  jest.clearAllMocks();
  global.resetMockStorage();
  global.fetch.mockReset();
});
