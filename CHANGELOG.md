# Changelog

## 0.1.1
- Site table opens on all reported countries; it previously defaulted to Canada when Canada was present.
- Reference date for the 12-month verification rule, defaulting to today and settable to a fixed date, recorded in the CSV, evidence JSON and provenance block.
- Site status flag notes that individual site status is commonly absent once a study has closed.
- Rule version raised to 0.1.1, because the flag text above changed what exports contain.
- Favicon.

## 0.1.0 (release candidate)
- Single NCT lookup, synthetic example, local v2 JSON import.
- Separate overall/site status and date precision checks; country filter.
- Reproducible site CSV and evidence inspection JSON, print.
- Source identification, data timestamp, rule version, and automated tests.
