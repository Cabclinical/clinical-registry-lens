# What each flag means

A flag marks something to look at. It does not grade a study.

- **Review needed** means the record holds something old, unclear or conflicting.
- **Not recorded** means an entry is missing, or the Lens cannot use it.

These are the same explanations the Lens shows beside each flag. The example lines come from made-up records, checked against a reference date of 2026-12-30.

## Unknown overall status

> The overall status is Unknown. Last known status: recruiting.

- **What it is:** The registry shows Unknown when a study last listed as open or active has passed its completion date and has not been verified within the past 2 years.
- **Why it is flagged:** The status no longer tells you what is happening in the study.
- **What it does not tell you:** Whether the study is open, finished or stopped. The registry treats Unknown studies as closed, but the study team has not confirmed that. Ask them.

Shown as "review needed". Code in downloads: `OVERALL_STATUS_UNKNOWN`. [Registry glossary: Unknown](https://clinicaltrials.gov/study-basics/glossary#unknown)

## Old verification date

> Last verified 2023-02, more than 12 months before the reference date, 2026-12-30.

- **What it is:** The date the sponsor or investigator last confirmed that the record was accurate.
- **Why it is flagged:** US rules call for this at least every 12 months for the trials they cover. The Lens uses 12 months for every record.
- **What it does not tell you:** That the record is wrong or that a rule was broken. An old date can be normal once all the required information has been submitted.

Shown as "review needed". Code in downloads: `VERIFICATION_AGE`. [Registry glossary: Last verified](https://clinicaltrials.gov/study-basics/glossary#last-verified) · [US rule: 42 CFR 11.64](https://www.ecfr.gov/current/title-42/chapter-I/subchapter-A/part-11/subpart-D/section-11.64)

## Verification date too close to call

> Last verified 2025-12. Without an exact day, the Lens cannot tell whether that is more than 12 months before the reference date, 2026-12-30.

- **What it is:** The date the sponsor or investigator last confirmed that the record was accurate.
- **Why it is flagged:** The Lens does not guess a missing day, so it asks you to look.
- **What it does not tell you:** That the date is old or wrong. As written, it could fall on either side of the 12-month line.

Shown as "review needed". Code in downloads: `VERIFICATION_AGE`. [Registry glossary: Last verified](https://clinicaltrials.gov/study-basics/glossary#last-verified)

## Verification date after the reference date

> Last verified 2027-01, which is after the reference date, 2026-12-30.

- **What it is:** The date the sponsor or investigator last confirmed that the record was accurate.
- **Why it is flagged:** A record is normally verified on or before the day you check it.
- **What it does not tell you:** Why the dates do not fit. The reference date may be set in the past, or the record may hold a mistake.

Shown as "review needed". Code in downloads: `VERIFICATION_AGE`. [Registry glossary: Last verified](https://clinicaltrials.gov/study-basics/glossary#last-verified)

## No usable verification date

> No verification date is recorded.

- **What it is:** The date the sponsor or investigator last confirmed that the record was accurate.
- **Why it is flagged:** Without it, the record does not show when anyone last confirmed it.
- **What it does not tell you:** That the record is out of date. The last update posted date is shown separately and is not a substitute.

Shown as "not recorded". Code in downloads: `VERIFICATION_AGE`. [Registry glossary: Last verified](https://clinicaltrials.gov/study-basics/glossary#last-verified)

## Site and study status disagree

> 1 site is marked Recruiting, but the overall status is Active not recruiting.

- **What it is:** A record has one overall status, and each site can have its own. They are separate entries.
- **Why it is flagged:** The registry’s definitions say that when a site is recruiting, the overall status should be Recruiting too.
- **What it does not tell you:** Which of the two is right. The Lens changes neither.

Shown as "review needed". Code in downloads: `STATUS_CONFLICT`. [Registry definition: Overall Recruitment Status](https://clinicaltrials.gov/policy/protocol-definitions#OverallStatus)

## Recruiting study with no recruiting site

> The study is marked Recruiting, but none of its 2 listed sites is.

- **What it is:** A record has one overall status, and each site can have its own. They are separate entries.
- **Why it is flagged:** The registry bases the overall status on the status of the sites, so the two should agree.
- **What it does not tell you:** That the study has stopped taking participants. Ask the study team.

Shown as "review needed". Code in downloads: `NO_RECRUITING_SITE_REPORTED`. [Registry definition: Overall Recruitment Status](https://clinicaltrials.gov/policy/protocol-definitions#OverallStatus)

## Sites without a status

> 1 of 2 sites has no usable status of its own.

- **What it is:** Each site can have its own recruitment status, separate from the study as a whole.
- **Why it is flagged:** The study is marked Recruiting, so each site’s status helps show where it is open.
- **What it does not tell you:** That the site is closed or not taking part. If you need to know, ask the study team.

Shown as "review needed". Code in downloads: `SITE_STATUS`. [Registry definition: Individual Site Status](https://clinicaltrials.gov/policy/protocol-definitions#FacilityStatus)

## Sites without a country

> 1 site has no country recorded.

- **What it is:** Each site row can list a facility, city, region and country.
- **Why it is flagged:** A site without a country is left out when you filter by country.
- **What it does not tell you:** That the site does not exist. The entry is only missing from the record.

Shown as "not recorded". Code in downloads: `LOCATION_COUNTRY`. [Registry definition: Facility Information](https://clinicaltrials.gov/policy/protocol-definitions#Facility)

## No sites listed

> No study sites are listed.

- **What it is:** The list of places where the study takes place.
- **Why it is flagged:** Without it, the record does not show where the study runs.
- **What it does not tell you:** That there are no sites. The list may only be missing from the record.

Shown as "not recorded". Code in downloads: `SITE_LIST`. [Registry definition: Facility Information](https://clinicaltrials.gov/policy/protocol-definitions#Facility)

## No usable overall status

> No overall status is recorded.

- **What it is:** One status for the whole study, such as Recruiting or Completed.
- **Why it is flagged:** Without it, the record does not show what stage the study has reached.
- **What it does not tell you:** Whether the study is open, finished or stopped.

Shown as "not recorded". Code in downloads: `OVERALL_STATUS`. [Registry definition: Overall Recruitment Status](https://clinicaltrials.gov/policy/protocol-definitions#OverallStatus)

## No last update date

> No last update posted date is recorded.

- **What it is:** The most recent date on which changes to the record appeared on ClinicalTrials.gov.
- **Why it is flagged:** Without it, you cannot tell when the record last changed.
- **What it does not tell you:** That the record has never been updated.

Shown as "not recorded". Code in downloads: `LAST_UPDATE`. [Registry glossary: Last update posted](https://clinicaltrials.gov/study-basics/glossary#last-update-posted)

## Results availability not stated

> The record does not say whether results are posted.

- **What it is:** A yes or no entry showing whether the registry holds summary results for the study.
- **Why it is flagged:** Without it, the Lens cannot tell you whether results are posted.
- **What it does not tell you:** That there are no results. Check the official record.

Shown as "not recorded". Code in downloads: `RESULTS_AVAILABILITY`. [Registry glossary: Study results](https://clinicaltrials.gov/study-basics/glossary#study-results)

## No brief title

> No brief title is recorded.

- **What it is:** A short title for the study, written for the public.
- **Why it is flagged:** The registry requires one, so the record or file may be incomplete.
- **What it does not tell you:** That the study has no title. The official title is a separate entry, which the Lens does not check.

Shown as "not recorded". Code in downloads: `TITLE`. [Registry definition: Brief Title](https://clinicaltrials.gov/policy/protocol-definitions#BriefTitle)
