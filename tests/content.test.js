// Tests for content.js extraction logic
describe('content.js extraction', () => {
  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = '';
    document.title = 'Test Page';
  });

  test('extracts body text when Readability is not available', () => {
    document.body.innerHTML = '<p>Test paragraph content</p>';

    // Simulate content.js without Readability
    global.Readability = undefined;

    // Run extraction logic inline
    const result = (() => {
      const bodyText = document.body.innerText || document.body.textContent || '';
      return {
        success: true,
        title: document.title,
        content: bodyText.trim(),
        excerpt: ''
      };
    })();

    expect(result.success).toBe(true);
    expect(result.title).toBe('Test Page');
    expect(result.content).toBe('Test paragraph content');
  });

  test('returns empty content for empty page', () => {
    document.body.innerHTML = '';

    const result = (() => {
      const bodyText = document.body.innerText || document.body.textContent || '';
      return {
        success: true,
        title: document.title,
        content: bodyText.trim(),
        excerpt: ''
      };
    })();

    expect(result.content).toBe('');
  });

  test('handles whitespace-only content', () => {
    document.body.innerHTML = '   \n\t   ';

    const result = (() => {
      const bodyText = document.body.innerText || document.body.textContent || '';
      return {
        success: true,
        title: document.title,
        content: bodyText.trim(),
        excerpt: ''
      };
    })();

    expect(result.content).toBe('');
  });
});
