# ClinicalRegistry Lens

A small, open-source clinical trial registry inspection utility maintained by Cabimeryl Clinical. It reads a public ClinicalTrials.gov v2 record, separates overall from individual site recruitment, reports record verification and posting dates, and makes information gaps visible.

**Status:** v0.1.2 initial release candidate. Not a clinical, regulatory or eligibility validation service.

## Try locally

Download this repository, then open `index.html` in a modern browser. The synthetic example and import work offline; live lookups need internet. If file-origin requests are restricted by your browser, serve the directory locally using `python -m http.server 8080` and open http://localhost:8080/.

- Enter a public NCT number or canonical HTTPS ClinicalTrials.gov study URL.
- Inspect overall status, recorded site status, date fields, and results indicator.
- Select the country filter. The CSV includes **all** original site rows and the JSON includes the flags, fields and provenance.
- Set the reference date if you need the 12-month verification rule applied against a fixed date rather than today, so the same record gives the same result later. It defaults to today and is recorded in the CSV, the evidence JSON and the provenance block.
- Save the full record from a live lookup. The file holds the registry record as retrieved, with the retrieval time (UTC) in its name, and can be imported again. It includes any study contact details the registry publishes; do not use them for marketing lists. The inspection JSON holds only selected fields and cannot be imported.
- Import a public ClinicalTrials.gov v2 study JSON record; the original retrieval date is unknown.

## GitHub Pages

Create a repository named `clinical-registry-lens`. Copy the files from this release into its root. Run the tests below, review the repository contents and history, and make it public only when ready. Settings → Pages → Deploy from a branch → main → /(root). All files are static. No backend, API key or build is required. Demo URL after deployment: https://cabclinical.github.io/clinical-registry-lens/

## Tests

Node.js 22+ is recommended; no npm install needed:

```sh
node tests/engine.test.cjs
```

## Data and limitations

Live information is obtained directly from ClinicalTrials.gov, e.g. `/api/v2/studies/{nctId}`, with `/api/v2/version` for the registry data timestamp. Not collected or stored by Lens; the upstream service receives study requests. Source data is sponsor-reported; registry record dates do not confirm live availability, eligibility, clinical effectiveness, or authorization.

Data attribution, latest processing timestamp when available, retrieval time, transformation description and rule version are shown. No public registry dataset is bundled. Synthetic example is fabricated. Source code is MIT licensed; upstream data is governed by [ClinicalTrials.gov terms](https://clinicaltrials.gov/terms-conditions). See [data definitions](https://clinicaltrials.gov/policy/protocol-definitions) and [API docs](https://clinicaltrials.gov/data-about-studies/learn-about-api). Do not use the registry for marketing contact lists.

The Lens review flag for verification greater than 12 months is a project-specific rule, not a compliance judgment. It is measured against the reference date, which defaults to today and can be set to a fixed date. Month/year-only dates use intervals, not invented days. Missing/unrecognized site status is explicitly shown; rows are not deduplicated. Recruitment overall and local are not conflated. An absence in a record does not establish absence in the real world. Results posted is a registry indicator, not proof of treatment effectiveness. Results not posted does not establish noncompliance. An overall status of Unknown is flagged for review with the last known status when the registry records one; it does not establish whether a study is open or closed.

## Contributions

See CONTRIBUTING.md and SECURITY.md. Use synthetic reproducible examples. No patient-specific details. No confidential Cabimeryl tools or datasets.

## License

MIT (software only). See LICENSE.
