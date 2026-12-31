# Changelog

## 0.6.0
- Guides with search, including a page that explains every flag, and a glossary of 42 key terms. Both have a button in the header.
- Light and dark theme, with a switch in the header. It follows your computer until you choose.
- New logo.
- Fixed: the header on a phone has space above and below the text.
- Shorter README. The detail is now in the guides.
- Fixed: after an update, a browser no longer mixes the new page with older saved styles or scripts.
- Code reformatted so it is easier to read.
- The checks and comparison rules are the same as in 0.5.0.

## 0.5.0
- "What this means" beside every flag: what the entry is, why it is flagged and what it does not tell you, with links to the registry's definitions. "Explain every flag" opens them all.
- Fixed: changing the reference date now updates the flags on screen at once. Before, the page could show one date while the flags used another. The 12-month flag names the date it used, on screen and in print.
- Fixed: the "Skip to content" link no longer switches to the first screen.
- Fixed: the site table is readable on a phone, and a printed report no longer leaves most of the first page empty.
- Comparisons start with one line of totals: added, no longer listed and changed.
- Clear messages when ClinicalTrials.gov limits requests, does not answer, has a fault or cannot be reached. If a set request fails, the page says that no study was checked.
- Security policy that lets the page run only its own files and connect only to ClinicalTrials.gov. Message for browsers without JavaScript. Better labels for screen readers.
- The version number is now in the footer.
- New synthetic example, showing four kinds of flag.
- Data dictionary, matching rules, how to cite, MCP quick start and a "Report a bad read" form.
- The checks and comparison rules are the same as in 0.4.0. Each flag's full text is unchanged in downloads and in the MCP server.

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
