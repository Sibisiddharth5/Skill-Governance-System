// Shared SGS MCP server factory — used by index.js (stdio) and any
// future gateway. Expects env vars to be loaded already
// (SGS_BASE_URL, SGS_EMAIL, SGS_PASSWORD or SGS_ACCESS_TOKEN).

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ROUTES } from "./routes.js";

// Resolved lazily so importing this module doesn't require env vars yet.
let _baseUrl;
let _token;
let _refreshToken;
let _credentials = null;

function getConfig() {
  if (_baseUrl) return { baseUrl: _baseUrl };
  _baseUrl = (process.env.SGS_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");
  _credentials = {
    email: process.env.SGS_EMAIL || "",
    password: process.env.SGS_PASSWORD || "",
  };
  _token = process.env.SGS_ACCESS_TOKEN || "";
  _refreshToken = process.env.SGS_REFRESH_TOKEN || "";
  if (!_token && (!_credentials.email || !_credentials.password)) {
    throw new Error(
      "SGS auth required: set SGS_EMAIL + SGS_PASSWORD (recommended), " +
      "or SGS_ACCESS_TOKEN (+ optional SGS_REFRESH_TOKEN)."
    );
  }
  return { baseUrl: _baseUrl };
}

async function login() {
  const { baseUrl } = getConfig();
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(_credentials),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.access_token) {
    throw new Error(`SGS login failed → HTTP ${res.status}: ${JSON.stringify(data)}`);
  }
  _token = data.access_token;
  _refreshToken = data.refresh_token || _refreshToken;
  return _token;
}

async function tryRefresh() {
  if (!_refreshToken) return false;
  const { baseUrl } = getConfig();
  try {
    const res = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh_token: _refreshToken }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.access_token) {
      _token = data.access_token;
      _refreshToken = data.refresh_token || _refreshToken;
      return true;
    }
  } catch { /* fall through to re-login */ }
  return false;
}

async function ensureToken() {
  if (_token) return _token;
  if (_credentials.email && _credentials.password) return login();
  throw new Error("No SGS credentials configured");
}

async function sgsRequest(method, path, { query, body } = {}) {
  const { baseUrl } = getConfig();
  const url = new URL(baseUrl + path);
  if (query && typeof query === "object") {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null) continue;
      if (Array.isArray(v)) {
        for (const item of v) url.searchParams.append(k, String(item));
      } else {
        url.searchParams.set(k, String(v));
      }
    }
  }

  const hasBody = body !== undefined && body !== null;
  const doFetch = (token) =>
    fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      },
      body: hasBody ? JSON.stringify(body) : undefined,
    });

  let token = await ensureToken();
  let res = await doFetch(token);

  // On 401: try refresh-token rotation, then full re-login, then retry once.
  if (res.status === 401) {
    const renewed = (await tryRefresh()) || (await login().then(() => true).catch(() => false));
    if (renewed) {
      token = _token;
      res = await doFetch(token);
    }
  }

  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    const detail = typeof data === "object" && data !== null ? JSON.stringify(data) : String(data);
    throw new Error(`SGS API ${method} ${path} → HTTP ${res.status}: ${detail}`);
  }
  return data;
}

const QUERY_OBJECT = z.record(z.any()).optional().describe(
  "Query string parameters as key/value pairs, e.g. { year: 2026, period: 'annual', limit: 50 }. Values are stringified; arrays are sent as repeated params."
);
const BODY = z
  .union([z.record(z.string(), z.any()), z.array(z.any())])
  .optional()
  .describe("JSON request body.");

function buildInputSchema(route) {
  const shape = {};
  for (const p of route.pathParams) {
    shape[p] = z.string().optional().describe(p);
  }
  if (route.query === "object") shape.query = QUERY_OBJECT;
  if (route.body) shape.body = BODY;
  return shape;
}

function toText(data) {
  if (data === null || data === undefined) return "(empty response — success)";
  return typeof data === "string" ? data : JSON.stringify(data, null, 2);
}

function buildHandler(route) {
  return async (args = {}) => {
    let path = route.path;
    const query = {};

    for (const p of route.pathParams) {
      const v = args[p];
      if (v === undefined || v === null || v === "") {
        throw new Error(`Missing required path parameter: ${p}`);
      }
      path = path.replaceAll(`{${p}}`, encodeURIComponent(String(v)));
    }

    if (args.query && typeof args.query === "object") {
      Object.assign(query, args.query);
    }

    const data = await sgsRequest(route.method, path, {
      query: Object.keys(query).length ? query : undefined,
      body: route.body ? args.body : undefined,
    });
    return { content: [{ type: "text", text: toText(data) }] };
  };
}

export function createSgsMcpServer() {
  getConfig(); // fail fast if credentials are missing
  const server = new McpServer(
    { name: "sgs", version: "1.0.0" },
    {
      instructions:
        "SGS (Skill Governance System) API tools. All tools are prefixed `sgs_`. " +
        "GET endpoints accept a `query` object for filters/pagination. " +
        "Write endpoints accept a `body` JSON object. " +
        "Auth is automatic via configured SGS credentials (JWT login + refresh). " +
        "File-upload (multipart) and file-download endpoints are not exposed as " +
        "named tools — use direct HTTP for those. " +
        "For endpoints not covered by a named tool, use `sgs_request`.",
    }
  );

  for (const route of ROUTES) {
    server.registerTool(
      `sgs_${route.name}`,
      {
        title: route.name,
        description: `${route.method} ${route.path} — ${route.description}`,
        inputSchema: buildInputSchema(route),
      },
      buildHandler(route)
    );
  }

  server.registerTool(
    "sgs_request",
    {
      title: "sgs_request",
      description:
        "Make an arbitrary SGS API request (JSON only). Use for endpoints not covered by named tools, e.g. file metadata lookups. path must start with /api.",
      inputSchema: {
        method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).describe("HTTP method"),
        path: z.string().describe("API path starting with /api/..."),
        query: QUERY_OBJECT,
        body: BODY,
      },
    },
    async ({ method, path, query, body }) => {
      if (!path.startsWith("/api")) {
        throw new Error("path must start with /api");
      }
      const data = await sgsRequest(method, path, { query, body });
      return { content: [{ type: "text", text: toText(data) }] };
    }
  );

  return server;
}

export { getConfig };
