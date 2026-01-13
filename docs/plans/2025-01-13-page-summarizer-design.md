# Page Summarizer Chrome Extension - Design

## Overview

A Chrome extension that summarizes emails, articles, and newsletters using a local Ollama model. No data leaves the user's machine.

## Requirements

- **Privacy-first**: All processing happens locally via Ollama
- **Smart extraction**: Automatically detect and extract main content (ignores nav, ads, sidebars)
- **Customizable prompt**: User can edit the summarization prompt template
- **Simple UI**: Small popup triggered by clicking extension icon

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Chrome Extension                   │
├─────────────────┬─────────────────┬─────────────────┤
│     Popup       │  Content Script │   Background    │
│  (popup.html)   │  (content.js)   │ (background.js) │
│                 │                 │                 │
│ • Summarize btn │ • Readability   │ • Ollama API    │
│ • Summary view  │ • Extract main  │ • Settings      │
│ • Copy/Regen    │   content       │   storage       │
└────────┬────────┴────────┬────────┴────────┬────────┘
         │                 │                 │
         │                 │                 ▼
         │                 │        ┌────────────────┐
         │                 │        │     Ollama     │
         │                 │        │ localhost:11434│
         └─────────────────┴────────►   (llama3.2)   │
                                    └────────────────┘
```

## User Flow

1. User clicks extension icon → popup opens
2. User clicks "Summarize" → content script extracts main content using Readability
3. Background script sends content to Ollama with user's prompt template
4. Summary displays in popup
5. User can copy or regenerate

## Popup UI

**States:**
- Ready - Shows "Summarize" button
- Loading - Shows spinner while generating
- Summary - Shows result with copy/regenerate buttons
- Error - Shows error message

**Layout (~350px wide):**
```
┌────────────────────────────────┐
│  📄 Page Summarizer      [⚙️] │
├────────────────────────────────┤
│                                │
│      [ Summarize Page ]        │
│                                │
│  • First key point             │
│  • Second takeaway             │
│  • Third point                 │
│                                │
│  [📋 Copy]    [🔄 Regenerate]  │
│                                │
└────────────────────────────────┘
```

**Settings panel:**
- Prompt template text area
- "Restore default prompt" link

## Technical Details

### Content Extraction
- Uses Mozilla's Readability.js (same as Firefox Reader View)
- Strips navigation, sidebars, ads, footers automatically
- Falls back to document.body.innerText if Readability fails

### Ollama Integration
```
POST http://localhost:11434/api/generate
{
  "model": "llama3.2:3b",
  "prompt": "<prompt with {content} replaced>",
  "stream": false
}
```

- Default model: llama3.2:3b
- Timeout: 60 seconds
- Content truncated to ~4000 words if too long

### Default Prompt
```
Summarize the following content in 3-5 concise bullet points.
Focus on key takeaways and actionable insights:

{content}
```

### Error Handling
- Ollama not running → "Please start Ollama and try again"
- Model not found → "Model not installed. Run: ollama pull llama3.2:3b"
- No content extracted → "Couldn't extract content from this page"
- Timeout → "Summary took too long. Try a shorter article"

### Chrome Permissions
- `activeTab` - read current page content
- `storage` - save prompt template
- `host_permissions` for localhost:11434 - call Ollama

## File Structure

```
page-summarizer/
├── manifest.json          # Extension config (Manifest V3)
├── popup/
│   ├── popup.html         # Popup UI
│   ├── popup.css          # Styling
│   └── popup.js           # Popup logic
├── scripts/
│   ├── content.js         # Content script (extracts page content)
│   └── background.js      # Service worker (Ollama API calls)
├── lib/
│   └── Readability.js     # Mozilla's content extractor
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── settings/
    ├── settings.html      # Settings page
    ├── settings.css
    └── settings.js
```

## Tech Stack

- Manifest V3 (required for Chrome extensions)
- Vanilla JS (lightweight, no framework needed)
- Readability.js (content extraction)
- Chrome Storage API (settings persistence)
