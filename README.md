# ClinicalRegistry Lens

[![Tests](https://github.com/Cabclinical/clinical-registry-lens/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/Cabclinical/clinical-registry-lens/actions/workflows/test.yml)

**Read a clinical trial record. See the gaps.**

ClinicalRegistry Lens inspects public ClinicalTrials.gov study records using transparent, reproducible checks. It shows what a record says, what is missing, and what needs a closer look. An open-source project by [Cabimeryl Clinical](https://cabimeryl.com/).

**[Try it live](https://cabclinical.github.io/clinical-registry-lens/)** · **[Guides](https://cabclinical.github.io/clinical-registry-lens/docs/)** · **[Glossary](https://cabclinical.github.io/clinical-registry-lens/docs/#/glossary)**

It runs in your browser. No account, no installation, no tracking.

![An inspection of the built-in synthetic example, showing overall status, dates and four flags, one with its explanation open](docs/screenshot.png)

*The built-in synthetic example. Not a real study.*

## Try an example

1. Open the [live page](https://cabclinical.github.io/clinical-registry-lens/).
2. Enter `NCT02374840` and select **Inspect live record**.
3. When checked in December 2026, the registry listed this study's overall status as Unknown. The Lens flagged that, showed the last known status, and noted that the record had not been verified for more than 12 months.
4. Select **What this means** beside a flag for a plain explanation, with a link to the registry's own definition.

You can also enter any other NCT number or ClinicalTrials.gov study URL, or select **Explore synthetic example**.

## What it does

- **Separates statuses.** Overall recruitment status and individual site status are different registry fields, and the Lens keeps them apart.
- **Shows the dates.** Verification date and last update posted appear separately, with a flag when verification is more than 12 months old.
- **Makes gaps visible.** Missing, unknown and conflicting entries are flagged. Each flag says what it means, what it does not tell you, and which registry field it came from.
- **Keeps the source.** Every report shows the official record, retrieval time, registry timestamp and rule version.
- **Gives the same answer twice.** The checks are fixed rules. The same record and reference date give the same flags.
- **Handles several studies.** [Check up to 20 studies](https://cabclinical.github.io/clinical-registry-lens/docs/#/several-studies) in one table, and save them as a set.
- **Shows what changed.** [Compare two versions](https://cabclinical.github.io/clinical-registry-lens/docs/#/compare) of a record, field by field.
- **Works with an AI assistant.** The same checks run as an [MCP server](mcp/README.md) on your computer.

## Guides

| Page | What it covers |
|---|---|
| [What each flag means](https://cabclinical.github.io/clinical-registry-lens/docs/#/flags) | Every flag in plain language, with links to the registry's definitions |
| [Glossary](https://cabclinical.github.io/clinical-registry-lens/docs/#/glossary) | Key terms in a study record and in the Lens |
| [Save and export](https://cabclinical.github.io/clinical-registry-lens/docs/#/save-and-export) | The files you can download |
| [Data dictionary](https://cabclinical.github.io/clinical-registry-lens/docs/#/data-dictionary) | Every column and field in those files |
| [Changelog](CHANGELOG.md) | What changed in each version |

The same pages are in the [docs](docs) folder, if you prefer to read them on GitHub.

## Who it is for

Students and researchers first: anyone learning to read a trial record, or checking how complete and current records are before using them in a review or a study. Research coordinators, librarians and data teams are welcome too.

## What it does not do

The Lens is for information only. It is not medical advice, regulatory verification or eligibility determination, and it does not grade a study. Sponsors and investigators report the records, and something absent from a record may still exist. Confirm participation details with the study team. Read the [full list of limits](https://cabclinical.github.io/clinical-registry-lens/docs/#/limits).

## Data and privacy

Live lookups go directly from your browser to the [ClinicalTrials.gov API](https://clinicaltrials.gov/data-about-studies/learn-about-api). Only public study IDs are sent. The Lens collects nothing, and no registry data is bundled with it. If you choose the light or dark theme, that choice is kept in your browser. Registry data is governed by the [ClinicalTrials.gov terms](https://clinicaltrials.gov/terms-conditions). See also the [registry definitions](https://clinicaltrials.gov/policy/protocol-definitions).

## Run it yourself

Download this repository and open `index.html` in a modern browser. The synthetic example and import work offline; live lookups need internet. The site is static, with no backend, API key or build step.

If your browser restricts local files, or to read the guides, run this in the folder and open `http://localhost:8080/`:

```sh
python -m http.server 8080
```

To host your own copy, fork the repository and turn on GitHub Pages for `main` and `/ (root)`. The page's security policy lets it run only its own files and connect only to ClinicalTrials.gov.

## Feedback and contributions

Found a record the Lens reads badly? [Report a bad read](https://github.com/Cabclinical/clinical-registry-lens/issues/new?template=bad-read.yml). For anything else, such as a check you would like to see, [open an issue](https://github.com/Cabclinical/clinical-registry-lens/issues). For code changes, see [CONTRIBUTING.md](CONTRIBUTING.md). For security concerns, see [SECURITY.md](SECURITY.md).

If the Lens is useful to you, a star helps others find it.

## How to cite

> Cabimeryl Clinical. ClinicalRegistry Lens, version 0.6.0 [software]. https://github.com/Cabclinical/clinical-registry-lens

See [how to cite](https://cabclinical.github.io/clinical-registry-lens/docs/#/cite) for a sentence you can adapt for a methods section.

## Status and license

v0.6.0. See the [changelog](CHANGELOG.md). The software is [MIT licensed](LICENSE); the license does not cover registry data.
