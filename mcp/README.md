# ClinicalRegistry Lens MCP server

Lets an AI assistant run the ClinicalRegistry Lens checks on public ClinicalTrials.gov records. It uses the same fixed rules as the [web page](https://cabclinical.github.io/clinical-registry-lens/) and runs on your computer.

## Install in the Claude desktop app

1. Download the `.mcpb` file from the [latest release](https://github.com/cabclinical/clinical-registry-lens/releases/latest).
2. In the Claude desktop app, open the Extensions settings, choose **Advanced settings**, then **Install Extension**, and select the file.
3. Choose a folder for saved records, or keep the default, `ClinicalRegistryLens` in your home folder.

## Use it with another MCP client

Install Node.js 18 or later, download this repository, and add this to the client's MCP settings with your own path:

```json
{
  "mcpServers": {
    "clinicalregistry-lens": {
      "command": "node",
      "args": ["/path/to/clinical-registry-lens/mcp/server.js"]
    }
  }
}
```

To keep saved records somewhere else, set the `LENS_FOLDER` environment variable. There is nothing else to install.

## What to ask

- "Use ClinicalRegistry Lens to check NCT02374840 and NCT04577352."
- "Save both of those studies so I can follow them."
- "What changed in the studies I follow?"

## Tools

| Tool | What it does |
|---|---|
| `inspect_studies` | Checks up to 20 current records for gaps, old dates and conflicts |
| `save_study_records` | Saves a dated copy of each full record in the Lens folder |
| `list_saved_records` | Lists the saved copies |
| `check_for_changes` | Compares saved copies with the current records |
| `compare_saved_records` | Compares two saved copies of the same study |

Files from **Save full record** on the web page work too. Move them into the Lens folder and keep their names.

## Same rules as the web page

The server runs the same rule files as the web page: `engine.js`, `compare.js` and `batch.js`. The same record and reference date give the same flags. Two things differ:

- The server lists every flag. The web page's table for several studies counts only those marked "review needed", and notes "not recorded" entries separately.
- The server gives the full text of each flag. The web page shows a short line with an explanation, and keeps the full text in the inspection JSON.

To check this yourself, run the tests from the main folder. They need Node.js 22 or later and no internet:

```sh
node tests/engine.test.cjs
node tests/compare.test.cjs
node tests/batch.test.cjs
node tests/mcp.test.cjs
```

## Good to know

- **Where data goes.** NCT numbers are sent to ClinicalTrials.gov. Results are passed to the AI assistant you use, under that service's own terms. The server writes only to the Lens folder and never changes or deletes a saved file.
- **Contact details.** Saved files include any study contact details the registry publishes. Do not use them for marketing lists.
- **An assistant may word things more strongly than the Lens does.** The Lens reports what a record says and what differs. It does not grade a study, explain a change or say whether it matters. Check important points against the official record.
- **Past versions cannot be retrieved.** Only records saved earlier can be compared.
- For information only. Not medical advice, regulatory verification or eligibility determination.

## Build the .mcpb file

```sh
sh mcp/build.sh
```

This needs Node.js and npm. It creates `clinicalregistry-lens.mcpb` in the main folder.
