# Page Summarizer

A privacy-focused Chrome extension that summarizes web pages using a local Ollama AI model. All processing happens on your machine—no data leaves your device.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-green?logo=googlechrome)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

## Features

- **Privacy-first**: All AI processing happens locally via Ollama
- **Real-time streaming**: Watch summaries appear word-by-word
- **Smart extraction**: Automatically extracts main content using Mozilla's Readability.js
- **Customizable prompts**: Edit the summarization prompt to your liking
- **Instant regenerate**: Cached content means quick re-summarization
- **Actionable errors**: Clear instructions when something goes wrong

## Prerequisites

### 1. Install Ollama

Download and install Ollama from [ollama.ai](https://ollama.ai):

```bash
# macOS (via Homebrew)
brew install ollama

# Or download directly from https://ollama.ai/download
```

### 2. Pull the Model

```bash
ollama pull llama3.2:3b
```

### 3. Start Ollama

```bash
ollama serve
```

Keep this running in the background while using the extension.

## Installation

### From Source

1. Clone this repository:
   ```bash
   git clone https://github.com/SijfWillem/summarisation-extension.git
   cd summarisation-extension
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable **Developer mode** (toggle in top right)

4. Click **Load unpacked** and select the cloned folder

5. The extension icon should appear in your toolbar

## Usage

1. Navigate to any article, blog post, or web page
2. Click the Page Summarizer extension icon
3. Click **"Summarize Page"**
4. Watch the summary stream in real-time
5. Use **Copy** to copy the summary or **Regenerate** for a new one

### Settings

Click the gear icon to customize:
- **Prompt Template**: Modify how summaries are generated
- Use `{content}` as a placeholder for the page content

Default prompt:
```
Summarize the following content in 3-5 concise bullet points.
Focus on key takeaways and actionable insights:

{content}
```

## Development

### Project Structure

```
page-summarizer/
├── manifest.json       # Chrome extension config (Manifest V3)
├── popup/
│   ├── popup.html      # Extension popup UI
│   ├── popup.css       # Styling
│   └── popup.js        # UI logic and streaming display
├── scripts/
│   ├── background.js   # Service worker: Ollama API, settings
│   ├── content.js      # Content extraction script
│   └── config.js       # Shared configuration (for tests)
├── lib/
│   └── Readability.js  # Mozilla's content extraction library
├── tests/
│   ├── setup.js        # Jest setup with Chrome API mocks
│   ├── background.test.js
│   ├── content.test.js
│   └── popup.test.js
└── icons/
    └── icon[16|48|128].png
```

### Running Tests

```bash
# Install dependencies
npm install

# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Key Technologies

- **Chrome Manifest V3**: Modern extension format
- **Vanilla JavaScript**: No frameworks, lightweight
- **Readability.js**: Mozilla's content extraction (same as Firefox Reader View)
- **Ollama API**: Local LLM inference
- **Jest**: Unit testing with Chrome API mocks

### Architecture

```
User clicks "Summarize"
        ↓
popup.js injects content.js into page
        ↓
content.js extracts text via Readability
        ↓
popup.js sends content to background.js
        ↓
background.js streams from Ollama API
        ↓
Chunks sent back to popup.js in real-time
        ↓
Summary displayed with typing animation
```

## Troubleshooting

### "Ollama is not running"

Start Ollama in your terminal:
```bash
ollama serve
```

### "Model not installed"

Pull the required model:
```bash
ollama pull llama3.2:3b
```

### "Could not extract content"

Some pages (like SPAs or heavily JavaScript-rendered sites) may not extract well. Try:
- Waiting for the page to fully load
- Using Reader Mode first (if available)
- Trying a different page

### Extension not appearing

1. Go to `chrome://extensions/`
2. Make sure Developer mode is enabled
3. Click "Load unpacked" and select the extension folder
4. Check for errors in the extension card

## Configuration

Key constants in `scripts/background.js`:

| Constant | Default | Description |
|----------|---------|-------------|
| `OLLAMA_API` | `http://localhost:11434/api/generate` | Ollama API endpoint |
| `DEFAULT_MODEL` | `llama3.2:3b` | Model to use for summarization |
| `MAX_CONTENT_LENGTH` | `15000` | Max characters sent to model (~4000 words) |

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes
4. Run tests: `npm test`
5. Commit: `git commit -m "feat: add my feature"`
6. Push: `git push origin feature/my-feature`
7. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- [Ollama](https://ollama.ai) for local LLM inference
- [Mozilla Readability](https://github.com/mozilla/readability) for content extraction
- [jest-chrome](https://github.com/extend-chrome/jest-chrome) for Chrome API mocking
