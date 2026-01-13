// Content script - extracts main content from the page using Readability

(function() {
  // Clone the document to avoid modifying the original
  const documentClone = document.cloneNode(true);

  // Try to use Readability for smart extraction
  if (typeof Readability !== 'undefined') {
    try {
      const reader = new Readability(documentClone);
      const article = reader.parse();

      if (article && article.textContent) {
        return {
          success: true,
          title: article.title || document.title,
          content: article.textContent.trim(),
          excerpt: article.excerpt || ''
        };
      }
    } catch (e) {
      console.error('Readability failed:', e);
    }
  }

  // Fallback: get body text
  const bodyText = document.body.innerText || document.body.textContent || '';

  return {
    success: true,
    title: document.title,
    content: bodyText.trim(),
    excerpt: ''
  };
})();
