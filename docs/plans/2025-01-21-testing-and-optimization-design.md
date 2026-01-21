# Testing and Optimization Design

## Overview

Add unit tests and comprehensive optimizations to the Page Summarizer Chrome extension.

## 1. Test Setup & Structure

**Framework:** Jest with `jest-chrome` for mocking Chrome APIs.

**File structure:**
```
tests/
  setup.js           → Jest setup, Chrome API mocks
  background.test.js → Test Ollama integration, settings, message handlers
  content.test.js    → Test Readability extraction, fallback logic
  popup.test.js      → Test UI state management, DOM interactions
```

**What we'll test:**
- `background.js`: Message routing, Ollama API calls (mocked), settings CRUD, error handling
- `content.js`: Content extraction with Readability, fallback to body text, error cases
- `popup.js`: State transitions (ready → loading → result/error), button handlers

**package.json setup:**
```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "jest-environment-jsdom": "^29.7.0",
    "jest-chrome": "^0.8.0"
  }
}
```

## 2. Performance Optimizations

### Ollama Response Streaming
- Change Ollama API call to `stream: true`
- Parse NDJSON chunks as they arrive
- Update popup incrementally via message passing

### Content Extraction Improvements
- Early bailout if page has no meaningful content (< 100 characters)
- Cache extracted content in popup.js for instant "Regenerate"
- Smart truncation preserving sentence boundaries

### Faster Startup
- Lazy-load settings only when settings panel opens
- Pre-check Ollama availability on popup open

## 3. Code Quality Improvements

### Async/Await Refactor
Replace `.then()/.catch()` chains with `async/await` for readability.

### Input Validation
- Validate message types in background.js
- Sanitize content length before Ollama calls
- Check for valid tab/URL before injection

### Error Handling
- Consistent error types: `OllamaError`, `ExtractionError`, `NetworkError`
- Timeout handling for Ollama calls (60s default)
- Handle extension context invalidation gracefully

### Constants & Configuration
- Extract magic numbers to `config.js`
- Add JSDoc comments to public functions
- Extract reusable DOM utilities

## 4. UX Improvements

### Streaming Progress Display
- Real-time summary text as Ollama generates
- Subtle typing cursor animation
- Elapsed time indicator

### Better Loading States
- Phase 1: "Extracting content..."
- Phase 2: "Connecting to Ollama..."
- Phase 3: "Generating summary..."

### Enhanced Error Messages
- Actionable errors with copy-able commands
- Context-specific retry options
- Installation links when Ollama not detected

### Minor Polish
- Disable button on click (prevent double-clicks)
- Show extracted content character count
- Smooth scroll to summary

## Implementation Order

1. Set up Jest and create test infrastructure
2. Write tests for existing functionality (baseline)
3. Refactor to async/await and add config.js
4. Implement streaming support
5. Add UX improvements
6. Update tests for new functionality
