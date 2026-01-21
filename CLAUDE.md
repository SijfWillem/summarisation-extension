# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Page Summarizer is a privacy-focused Chrome extension (Manifest V3) that summarizes web pages using a local Ollama AI model. All processing happens locally—no external API calls.

## Development Commands

**No build system**—this is a raw Chrome extension loaded directly.

### Loading the Extension
1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" and select this directory

### Testing
1. Ensure Ollama is running: `ollama serve`
2. Ensure model is installed: `ollama pull llama3.2:3b`
3. Navigate to any article page
4. Click the extension icon → "Summarize Page"

### Running Tests
```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

## Architecture

```
popup/          → UI layer (popup.html, popup.css, popup.js)
scripts/        → Extension logic
  background.js → Service worker: Ollama API communication, settings management
  content.js    → Injected script: extracts page content via Readability.js
lib/            → Third-party libraries
  Readability.js → Mozilla's content extraction library
```

### Data Flow
1. User clicks "Summarize Page" in popup
2. `popup.js` injects `Readability.js` and `content.js` into active tab
3. `content.js` extracts article content, returns structured data
4. `popup.js` sends content to `background.js` via Chrome messaging
5. `background.js` calls Ollama API (`localhost:11434/api/generate`)
6. Summary returned through message chain to popup display

### Key Constants (in background.js)
- `OLLAMA_API`: `http://localhost:11434`
- `DEFAULT_MODEL`: `llama3.2:3b`
- `MAX_CONTENT_LENGTH`: 15,000 characters

### Chrome APIs Used
- `chrome.storage.local` — Settings persistence
- `chrome.runtime.sendMessage` / `onMessage` — Component communication
- `chrome.scripting.executeScript` — Content script injection
- `chrome.tabs.query` — Active tab access

### Important Patterns
- **Async message handlers**: Message listeners must `return true` to keep the channel open for async responses (see `background.js`)
- **Document cloning**: `content.js` clones the document before Readability parsing to avoid modifying the page
- **Custom prompts**: Settings allow custom prompt templates using `{content}` as the placeholder for extracted text

## Code Conventions

- **JavaScript**: Vanilla JS, no frameworks. Promises with `.then()/.catch()` pattern.
- **CSS classes**: kebab-case (`.primary-btn`, `.settings-view`)
- **HTML IDs**: kebab-case (`#summarize-btn`, `#summary-text`)
- **JS variables**: camelCase; constants use UPPER_SNAKE_CASE
- **State toggling**: `.hidden` class added/removed via `classList`
