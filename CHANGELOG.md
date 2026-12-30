# Changelog

## 0.4.0
- MCP server, so an AI assistant can run the Lens checks on your own computer: inspect up to 20 studies, save dated records, and see what changed since.
- The web page works as in 0.3.0, and the checks and comparison rules are the same.

## 0.3.0
- Check up to 20 studies together, with one table showing which records have flags to review.
- Save the set as one file, then open it later to see which studies changed.
- Studies the registry does not return are named.
- Summary CSV and changes CSV for the whole set, and synthetic examples.
- The checks and comparison rules are the same as in 0.2.0.

## 0.2.0
- Compare two versions of the same study: a saved record against the current registry record, or two saved records.
- Covers overall status, enrolment, key dates, primary and secondary endpoints, eligibility, sites, title, sponsor, phase and results availability.
- Changes CSV, printable comparison, and a synthetic example.
- Rule version raised to 0.2.0. The single-record checks are the same as in 0.1.2.

## 0.1.2
- Overall status Unknown now raises a review flag, with the last known status when recorded. It previously raised none.
- "Save full record" button for live lookups. The saved file can be imported again.
- Source code link in the footer.
- Rule version raised to 0.1.2, because the new flag changes what exports contain.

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
