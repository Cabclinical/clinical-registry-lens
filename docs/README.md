# ClinicalRegistry Lens

**Read a clinical trial record. See the gaps.**

The Lens inspects public [ClinicalTrials.gov](https://clinicaltrials.gov/) study records using fixed rules. It shows what a record says, what is missing, and what needs a closer look.

**[Open the Lens](https://cabclinical.github.io/clinical-registry-lens/)**. It runs in your browser, with no account and no installation.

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

## Who it is for

Students and researchers first: anyone learning to read a trial record, or checking how complete and current records are before using them in a review or a study. Research coordinators, librarians and data teams are welcome too.

## Data and privacy

Live lookups go directly from your browser to the [ClinicalTrials.gov API](https://clinicaltrials.gov/data-about-studies/learn-about-api). Only public study IDs are sent. The Lens collects nothing, and no registry data is bundled with it. If you choose the light or dark theme, that choice is kept in your browser. Registry data is governed by the [ClinicalTrials.gov terms](https://clinicaltrials.gov/terms-conditions). See also the [registry definitions](https://clinicaltrials.gov/policy/protocol-definitions).

The search on these pages keeps a copy of the guides in your browser, so it can search without a server. It holds nothing about you or the studies you look up.
