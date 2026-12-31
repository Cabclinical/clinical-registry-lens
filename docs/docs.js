// Settings for the documentation site. Docsify (docs/vendor) turns the Markdown files into pages.
window.$docsify = {
  name: 'ClinicalRegistry Lens',
  nameLink: '#/',
  loadSidebar: true,
  subMaxLevel: 2,
  auto2top: true,
  relativePath: true,
  externalLinkTarget: '_blank',
  externalLinkRel: 'noopener noreferrer',
  // These two pages live outside docs, so that each has only one copy.
  alias: { '/ai-assistant': '/../mcp/README.md', '/changelog': '/../CHANGELOG.md' },
  search: { placeholder: 'Search', noData: 'No results', depth: 3 },
};

// Browsers do not let a page opened from a file read other files, so say where to go instead.
if (location.protocol === 'file:') {
  const link = document.createElement('a');
  link.href = 'https://cabclinical.github.io/clinical-registry-lens/docs/';
  link.textContent = 'Read the documentation online';
  document
    .getElementById('app')
    .replaceChildren('These pages need a web server. ', link, ', or open the .md files in this folder.');
} else {
  // Search goes first: Docsify starts as soon as it loads, and skips any add-on that arrives later.
  for (const src of ['vendor/search.min.js', 'vendor/docsify.min.js']) {
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    document.body.append(script);
  }
}
