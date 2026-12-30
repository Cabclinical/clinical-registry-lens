#!/bin/sh
# Packs the server and the shared rules into one installable file.
set -e
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/mcp"
cp engine.js compare.js batch.js LICENSE mcp/manifest.json "$work/"
cp mcp/server.js "$work/mcp/"
npx --yes @anthropic-ai/mcpb@2.1.2 pack "$work" clinicalregistry-lens.mcpb
