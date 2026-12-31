# Compare two versions

Open **[Compare two versions](https://cabclinical.github.io/clinical-registry-lens/#compare)** to see what changed in a study record. Compare a record you saved earlier with the current one, or two saved records. **Explore synthetic example** shows a comparison without any files.

The Lens compares overall status, enrolment, start and completion dates, primary and secondary endpoints, eligibility, sites, title, sponsor, phase and results availability. Each difference names its registry field, and one line gives the totals.

## How entries are matched

| What | How it is matched |
|---|---|
| Endpoints | By name, ignoring capitals. Time frame and description are then compared. |
| Eligibility | Line by line, exact wording. |
| Sites | By facility, city, state and country, ignoring capitals. Status is then compared. |
| Everything else | The recorded values are compared directly. |

Differences in spacing are ignored throughout. There is no fuzzy matching, so a reworded endpoint, eligibility line or site name appears as one no longer listed and one added.

The Lens cannot retrieve past versions, so save the full record of any study you want to follow. ClinicalTrials.gov shows past versions under each study's Record History tab.

## What a comparison does not show

- It shows differences between two records. It does not say why a change was made or whether it matters, and it does not show versions in between.
- Changes in order or spacing alone are not reported.
- Fields outside the list above are not compared.
