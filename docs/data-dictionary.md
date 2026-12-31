# Data dictionary

Every column and field in the files the Lens lets you download. For what the registry's own fields mean, see the [registry definitions](https://clinicaltrials.gov/policy/protocol-definitions).

- **Blank or `null`** means the record had no usable value, or the item does not apply.
- **Times** are in UTC, written like `2026-12-30T15:04:05.678Z`. **Dates** are written as the registry gives them, so some have no day.
- **Text that starts with `=`, `+`, `-` or `@`** gets a leading apostrophe in CSV files, so a spreadsheet does not run it as a formula.
- **Status values** in CSV files and the inspection JSON are the registry's own codes, such as `ACTIVE_NOT_RECRUITING`. The changes CSV uses plain words, such as `Active not recruiting`.

## Site rows CSV

From **Download all site rows CSV**. One row per listed site, whatever country filter is selected. A study with no listed sites has one row with the site columns blank.

| Column | What it holds |
|---|---|
| `nct_id` | NCT number |
| `source` | Where the record came from, in words |
| `source_url` | The study's page on ClinicalTrials.gov. Blank for synthetic examples |
| `retrieved_at` | When the Lens retrieved the record. Blank for imported records, because it cannot be verified |
| `registry_data_timestamp` | When the registry last processed its data, as it reports it |
| `reference_date` | The date the 12-month rule was measured against |
| `rule_version` | The Lens version whose rules were used |
| `mode` | `live`, `imported` or `synthetic` |
| `overall_status` | The study's overall status |
| `record_verification_date` | When the sponsor or investigator last confirmed the record |
| `last_update_posted` | When changes last appeared on ClinicalTrials.gov |
| `has_results` | `true` if results are posted, `false` if not |
| `location_row` | The site's position in the record, starting at 1 |
| `country` | Country |
| `region` | State, province or region |
| `city` | City |
| `facility` | Name of the site |
| `site_status` | The site's own status. Blank when the record has none |

## Inspection JSON

From **Download inspection JSON**. The Lens checks, selected fields and sources for one study. It cannot be imported.

| Field | What it holds |
|---|---|
| `schemaVersion` | The Lens version whose rules were used |
| `mode` | `live`, `imported` or `synthetic` |
| `asOf` | The reference date |
| `retrievedAt` | When the Lens retrieved the record. `null` for imported records |
| `dataTimestamp` | When the registry last processed its data, as it reports it |
| `source` | Where the record came from, in words |
| `sourceUrl` | The study's page on ClinicalTrials.gov |
| `apiUrl` | The address of the record in the registry's API |
| `nctId` | NCT number |
| `title` | Brief title |
| `sponsor` | Lead sponsor |
| `studyType` | Such as `INTERVENTIONAL` or `OBSERVATIONAL` |
| `phases` | List of phases, which can be empty |
| `overallStatus` | The study's overall status |
| `verificationDate` | When the sponsor or investigator last confirmed the record |
| `lastUpdatePosted` | When changes last appeared on ClinicalTrials.gov |
| `verificationAge` | Result of the 12-month rule: `recent`, `older`, `uncertain` (the date has no day and could fall on either side), `future` (after the reference date) or `unknown` (no usable date) |
| `hasResults` | `true` if results are posted, `false` if not |
| `locations` | List of sites, in the record's order |
| `locations[].row` | The site's position in the record, starting at 1 |
| `locations[].facility` | Name of the site |
| `locations[].city` | City |
| `locations[].region` | State, province or region |
| `locations[].country` | Country |
| `locations[].status` | The site's own status |
| `locations[].known` | `true` if the site's status is one the Lens recognizes and is not `UNKNOWN` |
| `locations[].recruiting` | `true` if the site's status is `RECRUITING` |
| `flags` | List of flags raised. See [Flag codes](#flag-codes) |
| `flags[].code` | Flag code |
| `flags[].state` | `review needed` or `not recorded` |
| `flags[].detail` | The full text of the flag |
| `flags[].field` | The registry field the flag came from |
| `transformation` | How the Lens turned the record into this file |

## Set summary CSV

From **Download summary CSV**, after checking several studies. One row per study, in the order entered. A study the registry did not return has a row that says so.

| Column | What it holds |
|---|---|
| `nct_id` | NCT number |
| `title` | Brief title, or `Not returned by the registry` |
| `sponsor` | Lead sponsor |
| `overall_status` | The study's overall status |
| `record_verification_date` | When the sponsor or investigator last confirmed the record |
| `last_update_posted` | When changes last appeared on ClinicalTrials.gov |
| `has_results` | `true` if results are posted, `false` if not |
| `site_rows` | Number of sites listed |
| `recruiting_site_rows` | Number of sites whose own status is Recruiting |
| `flags_review_needed` | Number of flags marked "review needed" |
| `flags_not_recorded` | Number of flags marked "not recorded" |
| `flag_codes` | The codes of all flags raised, separated by spaces. See [Flag codes](#flag-codes) |
| `source_url` | The study's page on ClinicalTrials.gov |
| `retrieved_at` | When the Lens retrieved the records |
| `registry_data_timestamp` | When the registry last processed its data, as it reports it |
| `reference_date` | The date the 12-month rule was measured against |
| `rule_version` | The Lens version whose rules were used |

## Changes CSV

From **Download changes CSV**, for one comparison or a whole set. One row per difference, and one row for each field that did not change.

| Column | What it holds |
|---|---|
| `nct_id` | NCT number |
| `field` | The field compared, in words. `Whole record` when the registry did not return the study |
| `registry_field` | The registry's name for the field |
| `change` | `changed`, `added`, `removed` (no longer listed), `unchanged`, `not recorded in either` or `not returned by the registry` |
| `item` | The endpoint, eligibility line or site that differs. Blank for single-value fields |
| `part` | Which part of the item changed, such as `Time frame` |
| `earlier` | Value in the earlier version |
| `later` | Value in the later version |
| `earlier_last_update_posted` | Last update posted date in the earlier version |
| `later_last_update_posted` | Last update posted date in the later version |
| `earlier_source` | `file`, `set`, `live` or `synthetic` |
| `later_source` | `file`, `set`, `live` or `synthetic` |
| `earlier_retrieved_at` | When the earlier version was retrieved, according to its file. Not verified |
| `later_retrieved_at` | When the later version was retrieved |
| `version_order` | How the Lens decided which version is older: `dated` (by last update posted), `live` (the current record is the later one) or `unknown` (shown in the order chosen) |
| `rule_version` | The Lens version whose rules were used |

## Set file

From **Save this set**. A JSON file with the full record of up to 20 studies, so the same set can be checked again later. It includes any study contact details the registry publishes.

| Field | What it holds |
|---|---|
| `type` | Always `clinicalregistry-lens-set` |
| `setVersion` | Version of this file format. Currently `1` |
| `lensVersion` | The Lens version that saved the file. For information only |
| `source` | Where the records came from, in words |
| `retrievedAt` | When the records were retrieved |
| `dataTimestamp` | When the registry last processed its data, as it reports it |
| `records` | List of full study records, each exactly as the registry sent it |

**Format versions.** `setVersion` goes up only if the layout of the file changes, not with each Lens release. Versions 0.3.0 to 0.6.0 all use version 1. The Lens refuses a set made in a newer format instead of reading it wrongly. If the format changes, the plan is for later versions to keep opening version 1 files.

## Full record

From **Save full record**. The study record exactly as the registry sent it, with nothing added, so it has no Lens version inside. The file name holds the NCT number and the retrieval time, for example `NCT02374840-record-20261230T150405Z.json`. The fields are the registry's own, described in its [data structure](https://clinicaltrials.gov/data-api/about-api/study-data-structure).

## Flag codes

The page shows a plain explanation beside each flag. A flag marks something to look at. It does not grade a study.

| Code | Raised when | State |
|---|---|---|
| `OVERALL_STATUS` | The overall status is missing, or not one the Lens recognizes | not recorded |
| `OVERALL_STATUS_UNKNOWN` | The overall status is Unknown | review needed |
| `VERIFICATION_AGE` | The verification date is more than 12 months before the reference date, after it, or too imprecise to tell | review needed |
|  | There is no usable verification date | not recorded |
| `LAST_UPDATE` | There is no usable last update posted date | not recorded |
| `SITE_LIST` | No sites are listed | not recorded |
| `SITE_STATUS` | One or more sites have no usable status | review needed if the study is Recruiting, otherwise not recorded |
| `LOCATION_COUNTRY` | One or more sites have no country | not recorded |
| `STATUS_CONFLICT` | A site is Recruiting but the study is not | review needed |
| `NO_RECRUITING_SITE_REPORTED` | The study is Recruiting but none of its listed sites is | review needed |
| `RESULTS_AVAILABILITY` | The record does not say whether results are posted | not recorded |
| `TITLE` | There is no brief title | not recorded |
