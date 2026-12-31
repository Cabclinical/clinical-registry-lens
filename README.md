# ClinicalRegistry Lens

[![Tests](https://github.com/Cabclinical/clinical-registry-lens/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/Cabclinical/clinical-registry-lens/actions/workflows/test.yml)

**Read a clinical trial record. See the gaps.**

ClinicalRegistry Lens inspects public ClinicalTrials.gov study records using transparent, reproducible checks. It shows what a record says, what is missing, and what needs a closer look. An open-source project by [Cabimeryl Clinical](https://cabimeryl.com/).

### [Try it live](https://cabclinical.github.io/clinical-registry-lens/)

It runs in your browser. No account, no installation, no tracking.

![An inspection of the built-in synthetic example, showing overall status, dates and four flags, one with its explanation open](docs/screenshot.png)

*The built-in synthetic example. Not a real study.*

## Try an example

1. Open the [live page](https://cabclinical.github.io/clinical-registry-lens/).
2. Enter `NCT02374840` and select **Inspect live record**.
3. When checked in December 2026, the registry listed this study's overall status as Unknown. The Lens flagged that, showed the last known status, and noted that the record had not been verified for more than 12 months.
4. Select **What this means** beside a flag for a plain explanation, with a link to the registry's own definition.

You can also enter any other NCT number or ClinicalTrials.gov study URL, or select **Explore synthetic example**.

## Check up to 20 studies

Open **[Check several studies](https://cabclinical.github.io/clinical-registry-lens/#set)** and paste up to 20 NCT numbers. One table shows each study's status, verification date, results availability and anything to review. Any study the registry does not return is named.

**Save this set** keeps all the records in one file. Open that file later and the Lens gets the current records and shows which studies changed.

## Compare two versions

Open **[Compare two versions](https://cabclinical.github.io/clinical-registry-lens/#compare)** to see what changed in a study record. Compare a record you saved earlier with the current one, or two saved records. **Explore synthetic example** shows a comparison without any files.

The Lens compares overall status, enrolment, start and completion dates, primary and secondary endpoints, eligibility, sites, title, sponsor, phase and results availability. Each difference names its registry field, and one line gives the totals.

### How entries are matched

| What | How it is matched |
|---|---|
| Endpoints | By name, ignoring capitals. Time frame and description are then compared. |
| Eligibility | Line by line, exact wording. |
| Sites | By facility, city, state and country, ignoring capitals. Status is then compared. |
| Everything else | The recorded values are compared directly. |

Differences in spacing are ignored throughout. There is no fuzzy matching, so a reworded endpoint, eligibility line or site name appears as one no longer listed and one added.

The Lens cannot retrieve past versions, so save the full record of any study you want to follow. ClinicalTrials.gov shows past versions under each study's Record History tab.

## Use it with an AI assistant

The Lens also comes as an MCP server, a small program that lets an AI assistant such as Claude run the same checks for you. It runs on your computer.

1. Download the `.mcpb` file from the [latest release](https://github.com/Cabclinical/clinical-registry-lens/releases/latest).
2. In the Claude desktop app, open the Extensions settings, choose **Advanced settings**, then **Install Extension**, and select the file.
3. Ask: "Use ClinicalRegistry Lens to check NCT02374840."

The [full guide](mcp/README.md) covers other AI assistants, saved records and privacy.

### Same rules on the page and in the MCP server

Both run the same rule files, `engine.js`, `compare.js` and `batch.js`, so the same record and reference date give the same flags. What differs:

| | Web page | MCP server |
|---|---|---|
| Flags for a set of studies | The table counts "review needed" flags. "Not recorded" entries are noted separately | Lists every flag |
| Flag wording | A short line with an explanation. The full text is in the inspection JSON | The full text |
| Keeping records | You download files | Saves dated files in the Lens folder |

## What it does

- **Separates statuses.** Overall recruitment status and individual site status are different registry fields, and the Lens keeps them apart.
- **Shows the dates.** Verification date and last update posted appear separately, with a flag when verification is more than 12 months old.
- **Makes gaps visible.** Missing, unknown and conflicting entries are flagged. Each flag says what it means, what it does not tell you, and which registry field it came from.
- **Keeps the source.** Every report shows the official record, retrieval time, registry timestamp and rule version.
- **Gives the same answer twice.** The checks are fixed rules. The same record and reference date give the same flags.

## Who it is for

Students and researchers first: anyone learning to read a trial record, or checking how complete and current records are before using them in a review or a study. Research coordinators, librarians and data teams are welcome too.

## Save and export

| Option | What you get |
|---|---|
| Save full record | The registry record as retrieved, with the retrieval time (UTC) in the file name. Can be imported again, or compared with a later version. |
| Save this set | The full records of up to 20 studies in one file. Open it later to see what changed. |
| Download inspection JSON | The flags, selected fields and provenance. Cannot be imported. |
| Download all site rows CSV | Every site row, whatever country filter is selected. |
| Download changes CSV | Every difference found in a comparison, one per row, with the fields checked and unchanged. |
| Set summary CSV | One row per study in a set: status, dates, site counts and flags. |
| Set changes CSV | Every difference found across a set you saved earlier, one per row. |
| Print report | The current report, from your browser. Explanations you have open are printed too. |

The [data dictionary](docs/data-dictionary.md) describes every column and field, including the set file format.

Saved records include any study contact details the registry publishes. Do not use them for marketing lists. The same applies to saved sets.

**Import record JSON** opens a saved ClinicalTrials.gov v2 study record. It is processed in your browser, and its original retrieval date is not verified.

## What it does not do

The Lens is for information only. It is not medical advice, regulatory verification or eligibility determination, and it does not grade a study.

- Records are reported by study sponsors and investigators. Dates in a record do not confirm that a study is open now.
- The 12-month flag is a Lens rule, not a compliance finding. It is measured against the reference date, which is shown with the flag, defaults to today and can be changed at any time.
- An overall status of Unknown does not establish whether a study is open or closed.
- Something absent from a record may still exist. A record with no listed sites does not show that there are none.
- Posted results do not show that a treatment works. Results not posted do not show noncompliance.
- Month-only and year-only dates are treated as ranges, not given an invented day. Site rows are not deduplicated.
- A comparison shows differences between two records. It does not say why a change was made or whether it matters, and it does not show versions in between.
- Changes in order or spacing alone are not reported. See [how entries are matched](#how-entries-are-matched).
- Fields outside the list above are not compared.

Confirm participation details with the study team.

## Data and privacy

Live lookups go directly from your browser to the [ClinicalTrials.gov API](https://clinicaltrials.gov/data-about-studies/learn-about-api). Only public study IDs are sent. The Lens does not collect or store anything, and no registry data is bundled with it. Registry data is governed by the [ClinicalTrials.gov terms](https://clinicaltrials.gov/terms-conditions). See also the [registry definitions](https://clinicaltrials.gov/policy/protocol-definitions).

## Run it yourself

Download this repository and open `index.html` in a modern browser. The synthetic example and import work offline; live lookups need internet. If your browser restricts local files, run this in the folder and open http://localhost:8080/:

```sh
python -m http.server 8080
```

The site is static, with no backend, API key or build step. To host your own copy, fork the repository and turn on GitHub Pages for `main` and `/ (root)`.

The page's security policy lets it run only its own files and connect only to ClinicalTrials.gov.

To run the tests (Node.js 22 or later recommended, nothing to install):

```sh
node tests/engine.test.cjs
node tests/compare.test.cjs
node tests/batch.test.cjs
node tests/mcp.test.cjs
node tests/explain.test.cjs
node tests/docs.test.cjs
```

## Feedback and contributions

Found a record the Lens reads badly? [Report a bad read](https://github.com/Cabclinical/clinical-registry-lens/issues/new?template=bad-read.yml). For anything else, such as a check you would like to see, [open an issue](https://github.com/Cabclinical/clinical-registry-lens/issues). For code changes, see [CONTRIBUTING.md](CONTRIBUTING.md). For security concerns, see [SECURITY.md](SECURITY.md).

If the Lens is useful to you, a star helps others find it.

## How to cite

Name the version you used, because the checks can change between versions:

> Cabimeryl Clinical. ClinicalRegistry Lens, version 0.5.0 [software]. https://github.com/Cabclinical/clinical-registry-lens

GitHub's **Cite this repository** button gives the same details in other formats.

For a methods section, you can adapt this sentence:

> ClinicalTrials.gov records were retrieved on [date] and checked for missing, unknown, old or conflicting entries using ClinicalRegistry Lens, version 0.5.0, with a reference date of [YYYY-MM-DD].

Please do not write that the Lens assessed the quality of a study. It checks what a record says, not how good the study is.

## Status and license

v0.5.0. See the [changelog](CHANGELOG.md). The software is [MIT licensed](LICENSE); the license does not cover registry data.
