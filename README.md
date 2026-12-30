# ClinicalRegistry Lens

**Read a clinical trial record. See the gaps.**

ClinicalRegistry Lens inspects public ClinicalTrials.gov study records using transparent, reproducible checks. It shows what a record says, what is missing, and what needs a closer look. An open-source project by [Cabimeryl Clinical](https://cabimeryl.com/).

### [Try it live](https://cabclinical.github.io/clinical-registry-lens/)

It runs in your browser. No account, no installation, no tracking.

![An inspection of the built-in synthetic example, showing overall status, dates and evidence checks](docs/screenshot.png)

*The built-in synthetic example. Not a real study.*

## Try an example

1. Open the [live page](https://cabclinical.github.io/clinical-registry-lens/).
2. Enter `NCT02374840` and select **Inspect live record**.
3. When checked in December 2026, the registry listed this study's overall status as Unknown. The Lens flagged that, showed the last known status, and noted that the record had not been verified for more than 12 months.

You can also enter any other NCT number or ClinicalTrials.gov study URL, or select **Explore synthetic example**.

## Check up to 20 studies

Open **[Check several studies](https://cabclinical.github.io/clinical-registry-lens/#set)** and paste up to 20 NCT numbers. One table shows each study's status, verification date, results availability and anything to review. Any study the registry does not return is named.

**Save this set** keeps all the records in one file. Open that file later and the Lens gets the current records and shows which studies changed.

## Compare two versions

Open **[Compare two versions](https://cabclinical.github.io/clinical-registry-lens/#compare)** to see what changed in a study record. Compare a record you saved earlier with the current one, or two saved records. **Explore synthetic example** shows a comparison without any files.

The Lens compares overall status, enrolment, start and completion dates, primary and secondary endpoints, eligibility, sites, title, sponsor, phase and results availability. Each difference names its registry field.

The Lens cannot retrieve past versions, so save the full record of any study you want to follow. ClinicalTrials.gov shows past versions under each study's Record History tab.

## Use it with an AI assistant

The Lens also comes as an MCP server, a small program that lets an AI assistant such as Claude run the same checks for you. It runs on your computer. See [how to install and use it](mcp/README.md).

## What it does

- **Separates statuses.** Overall recruitment status and individual site status are different registry fields, and the Lens keeps them apart.
- **Shows the dates.** Verification date and last update posted appear separately, with a flag when verification is more than 12 months old.
- **Makes gaps visible.** Missing, unknown and conflicting entries are flagged, each with the registry field it came from.
- **Keeps the source.** Every report shows the official record, retrieval time, registry timestamp and rule version.
- **Gives the same answer twice.** The checks are fixed rules. The same record and reference date give the same flags.

## Who it is for

Anyone who works with trial registry records and needs to know how complete and current a record is: researchers, research coordinators, librarians, students and data teams.

## Save and export

| Option | What you get |
|---|---|
| Save full record | The registry record as retrieved, with the retrieval time (UTC) in the file name. Can be imported again, or compared with a later version. |
| Save this set | The full records of up to 20 studies in one file. Open it later to see what changed. |
| Download inspection JSON | The flags, selected fields and provenance. Cannot be imported. |
| Download all site rows CSV | Every site row, whatever country filter is selected. |
| Download changes CSV | Every difference found in a comparison, one per row, with the fields checked and unchanged. |
| Set CSV | One row per study, or every change across the set. |
| Print report | The current report, from your browser. |

Saved records include any study contact details the registry publishes. Do not use them for marketing lists. The same applies to saved sets.

**Import record JSON** opens a saved ClinicalTrials.gov v2 study record. It is processed in your browser, and its original retrieval date is not verified.

## What it does not do

The Lens is for information only. It is not medical advice, regulatory verification or eligibility determination, and it does not grade a study.

- Records are reported by study sponsors and investigators. Dates in a record do not confirm that a study is open now.
- The 12-month flag is a Lens rule, not a compliance finding. It is measured against the reference date, which defaults to today and can be fixed.
- An overall status of Unknown does not establish whether a study is open or closed.
- Something absent from a record may still exist. A record with no listed sites does not show that there are none.
- Posted results do not show that a treatment works. Results not posted do not show noncompliance.
- Month-only and year-only dates are treated as ranges, not given an invented day. Site rows are not deduplicated.

- A comparison shows differences between two records. It does not say why a change was made or whether it matters, and it does not show versions in between.
- Endpoints, eligibility lines and sites are matched by name. A reworded one appears as one no longer listed and one added. Changes in order or spacing alone are not reported.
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

To run the rule tests (Node.js 22 or later recommended, nothing to install):

```sh
node tests/engine.test.cjs
node tests/compare.test.cjs
node tests/batch.test.cjs
node tests/mcp.test.cjs
```

## Feedback and contributions

Found a record the Lens reads badly, or a check you would like to see? [Open an issue](https://github.com/cabclinical/clinical-registry-lens/issues) with the NCT number and what you expected. For code changes, see [CONTRIBUTING.md](CONTRIBUTING.md). For security concerns, see [SECURITY.md](SECURITY.md).

If the Lens is useful to you, a star helps others find it.

## Status, citation and license

v0.4.0. See the [changelog](CHANGELOG.md).

To cite the Lens, use **Cite this repository** on GitHub or [CITATION.cff](CITATION.cff). The software is [MIT licensed](LICENSE); the license does not cover registry data.
