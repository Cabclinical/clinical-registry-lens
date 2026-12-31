# Contributing

Open an issue with an explanation, expected behaviour and a minimal synthetic fixture. Preserve data-source distinctions, avoid clinical conclusions and never include patient data, credentials or private business records.

## Code changes

Fork the project, make the change with a regression test, run every test and open a pull request. The tests need Node.js 22 or later and nothing to install:

```sh
node tests/engine.test.cjs
node tests/compare.test.cjs
node tests/batch.test.cjs
node tests/mcp.test.cjs
node tests/explain.test.cjs
node tests/docs.test.cjs
```

Format the code before you commit: `npx prettier@3 --write .`

## Versions

A new version changes the number in `engine.js`, `mcp/manifest.json`, `CITATION.cff`, `README.md`, `docs/cite.md`, the page footer, and after `?v=` on the scripts and styles in `index.html` and `docs/index.html`. The tests fail if one is missed.

## Flags

Give any new flag an entry in `explain.js`, `docs/data-dictionary.md` and `tools/flags-page.cjs`, then run `node tools/flags-page.cjs` to update the flags page. Do the same after changing an explanation.

## Guides

The [guides](https://cabclinical.github.io/clinical-registry-lens/docs/) show the Markdown files in `docs`. Add a new page to `docs/_sidebar.md`. The AI assistant page and the changelog come from `mcp/README.md` and `CHANGELOG.md`, so edit those files instead. To see the site on your computer, run `python -m http.server 8080` in the main folder and open `http://localhost:8080/docs/`.
