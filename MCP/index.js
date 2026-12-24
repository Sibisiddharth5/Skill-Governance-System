#!/usr/bin/env node
// SGS MCP Server — exposes the SGS backend REST API as MCP tools.
//
// Configuration (env vars or .env file in this directory):
//   SGS_BASE_URL      e.g. "http://localhost:8000" (default)
//   SGS_EMAIL         login email for the SGS backend
//   SGS_PASSWORD      login password for the SGS backend
//   — or —
//   SGS_ACCESS_TOKEN  a JWT access token (optional SGS_REFRESH_TOKEN)
//
// Transport: stdio (default for local MCP clients).

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ROUTES } from "./routes.js";
import { createSgsMcpServer } from "./mcp-lib.js";

// ── Minimal .env loader (no dependency) ──────────────────────────────
const here = dirname(fileURLToPath(import.meta.url));
const envPath = join(here, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith("#") && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

const server = createSgsMcpServer();
const transport = new StdioServerTransport();
await server.connect(transport);
console.error(
  `SGS MCP running (${ROUTES.length + 1} tools) — base: ${process.env.SGS_BASE_URL || "http://localhost:8000"}`
);
