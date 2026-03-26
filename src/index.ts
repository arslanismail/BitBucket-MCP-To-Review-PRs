import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { BitbucketClient } from "./bitbucket-client.js";
import { listWorkspaces } from "./tools/list-workspaces.js";
import { listRepositories } from "./tools/list-repositories.js";
import { listPullRequests } from "./tools/list-pull-requests.js";
import { getPullRequest } from "./tools/get-pull-request.js";
import { getPullRequestDiff } from "./tools/get-pull-request-diff.js";
import { getPullRequestDiffstat } from "./tools/get-pull-request-diffstat.js";
import { getPullRequestComments } from "./tools/get-pull-request-comments.js";
import { getPullRequestCommits } from "./tools/get-pull-request-commits.js";
import { getPrFromLink } from "./tools/get-pr-from-link.js";
import { getFileContents } from "./tools/get-file-contents.js";

function log(msg: string) {
  console.error(`[bitbucket-mcp-server] ${msg}`);
}

// --- Environment validation ---
const username = process.env.BITBUCKET_USERNAME ?? "";
const token = process.env.BITBUCKET_TOKEN ?? "";

if (!username || !token) {
  log(
    "WARNING: BITBUCKET_USERNAME and/or BITBUCKET_TOKEN not set. Tools will fail with auth errors.",
  );
}

const client = new BitbucketClient(username, token);

// --- Validate connectivity (non-fatal — tools will report errors individually) ---
try {
  await client.validateConnection();
  log("Connected to Bitbucket API successfully.");
} catch (err) {
  log(`WARNING: Could not validate Bitbucket API connection: ${(err as Error).message}`);
  log("Server will start anyway. Tools will report errors if credentials are invalid.");
}

// --- MCP Server setup ---
const server = new Server(
  { name: "bitbucket-mcp-server", version: "1.0.0" },
  { capabilities: { tools: {} } },
);

// --- Tool definitions ---
const TOOL_DEFS = [
  {
    name: "list_workspaces",
    description: "List all Bitbucket workspaces accessible to the authenticated user.",
    inputSchema: { type: "object" as const, properties: {}, required: [] },
  },
  {
    name: "list_repositories",
    description: "List repositories in a Bitbucket workspace.",
    inputSchema: {
      type: "object" as const,
      properties: { workspace: { type: "string", description: "Workspace slug" } },
      required: ["workspace"],
    },
  },
  {
    name: "list_pull_requests",
    description: "List pull requests for a repository. Defaults to OPEN state.",
    inputSchema: {
      type: "object" as const,
      properties: {
        workspace: { type: "string", description: "Workspace slug" },
        repo_slug: { type: "string", description: "Repository slug" },
        state: {
          type: "string",
          description: "PR state filter: OPEN, MERGED, DECLINED, SUPERSEDED",
          enum: ["OPEN", "MERGED", "DECLINED", "SUPERSEDED"],
        },
      },
      required: ["workspace", "repo_slug"],
    },
  },
  {
    name: "get_pull_request",
    description: "Get full details of a specific pull request.",
    inputSchema: {
      type: "object" as const,
      properties: {
        workspace: { type: "string", description: "Workspace slug" },
        repo_slug: { type: "string", description: "Repository slug" },
        pull_request_id: { type: "number", description: "Pull request ID" },
      },
      required: ["workspace", "repo_slug", "pull_request_id"],
    },
  },
  {
    name: "get_pull_request_diff",
    description: "Get the unified diff of a pull request.",
    inputSchema: {
      type: "object" as const,
      properties: {
        workspace: { type: "string", description: "Workspace slug" },
        repo_slug: { type: "string", description: "Repository slug" },
        pull_request_id: { type: "number", description: "Pull request ID" },
      },
      required: ["workspace", "repo_slug", "pull_request_id"],
    },
  },
  {
    name: "get_pull_request_diffstat",
    description: "Get the diffstat summary (files changed, lines added/removed) of a pull request.",
    inputSchema: {
      type: "object" as const,
      properties: {
        workspace: { type: "string", description: "Workspace slug" },
        repo_slug: { type: "string", description: "Repository slug" },
        pull_request_id: { type: "number", description: "Pull request ID" },
      },
      required: ["workspace", "repo_slug", "pull_request_id"],
    },
  },
  {
    name: "get_pull_request_comments",
    description: "Get all comments on a pull request, including inline code comments.",
    inputSchema: {
      type: "object" as const,
      properties: {
        workspace: { type: "string", description: "Workspace slug" },
        repo_slug: { type: "string", description: "Repository slug" },
        pull_request_id: { type: "number", description: "Pull request ID" },
      },
      required: ["workspace", "repo_slug", "pull_request_id"],
    },
  },
  {
    name: "get_pull_request_commits",
    description: "Get the list of commits in a pull request.",
    inputSchema: {
      type: "object" as const,
      properties: {
        workspace: { type: "string", description: "Workspace slug" },
        repo_slug: { type: "string", description: "Repository slug" },
        pull_request_id: { type: "number", description: "Pull request ID" },
      },
      required: ["workspace", "repo_slug", "pull_request_id"],
    },
  },
  {
    name: "get_pr_from_link",
    description: "Parse a Bitbucket PR URL and return the PR details, diff, and diffstat in one call.",
    inputSchema: {
      type: "object" as const,
      properties: {
        url: { type: "string", description: "Full Bitbucket pull request URL" },
      },
      required: ["url"],
    },
  },
  {
    name: "get_file_contents",
    description: "Get the contents of a file at a specific commit.",
    inputSchema: {
      type: "object" as const,
      properties: {
        workspace: { type: "string", description: "Workspace slug" },
        repo_slug: { type: "string", description: "Repository slug" },
        commit: { type: "string", description: "Commit hash or ref" },
        path: { type: "string", description: "File path in the repository" },
      },
      required: ["workspace", "repo_slug", "commit", "path"],
    },
  },
];

// --- Register ListTools handler ---
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOL_DEFS,
}));

// --- Register CallTool handler ---
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result: unknown;

    switch (name) {
      case "list_workspaces":
        result = await listWorkspaces(client);
        break;
      case "list_repositories":
        if (!args?.workspace) throw new Error("Missing required parameter: workspace");
        result = await listRepositories(client, args as { workspace: string });
        break;
      case "list_pull_requests":
        if (!args?.workspace || !args?.repo_slug)
          throw new Error("Missing required parameters: workspace, repo_slug");
        result = await listPullRequests(client, args as { workspace: string; repo_slug: string; state?: string });
        break;
      case "get_pull_request":
        if (!args?.workspace || !args?.repo_slug || args?.pull_request_id == null)
          throw new Error("Missing required parameters: workspace, repo_slug, pull_request_id");
        result = await getPullRequest(client, args as { workspace: string; repo_slug: string; pull_request_id: number });
        break;
      case "get_pull_request_diff":
        if (!args?.workspace || !args?.repo_slug || args?.pull_request_id == null)
          throw new Error("Missing required parameters: workspace, repo_slug, pull_request_id");
        result = await getPullRequestDiff(client, args as { workspace: string; repo_slug: string; pull_request_id: number });
        break;
      case "get_pull_request_diffstat":
        if (!args?.workspace || !args?.repo_slug || args?.pull_request_id == null)
          throw new Error("Missing required parameters: workspace, repo_slug, pull_request_id");
        result = await getPullRequestDiffstat(client, args as { workspace: string; repo_slug: string; pull_request_id: number });
        break;
      case "get_pull_request_comments":
        if (!args?.workspace || !args?.repo_slug || args?.pull_request_id == null)
          throw new Error("Missing required parameters: workspace, repo_slug, pull_request_id");
        result = await getPullRequestComments(client, args as { workspace: string; repo_slug: string; pull_request_id: number });
        break;
      case "get_pull_request_commits":
        if (!args?.workspace || !args?.repo_slug || args?.pull_request_id == null)
          throw new Error("Missing required parameters: workspace, repo_slug, pull_request_id");
        result = await getPullRequestCommits(client, args as { workspace: string; repo_slug: string; pull_request_id: number });
        break;
      case "get_pr_from_link":
        if (!args?.url) throw new Error("Missing required parameter: url");
        result = await getPrFromLink(client, args as { url: string });
        break;
      case "get_file_contents":
        if (!args?.workspace || !args?.repo_slug || !args?.commit || !args?.path)
          throw new Error("Missing required parameters: workspace, repo_slug, commit, path");
        result = await getFileContents(client, args as { workspace: string; repo_slug: string; commit: string; path: string });
        break;
      default:
        return {
          content: [{ type: "text" as const, text: `Unknown tool: ${name}` }],
          isError: true,
        };
    }

    return {
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log(`ERROR: Tool ${name} failed: ${message}`);
    return {
      content: [{ type: "text" as const, text: message }],
      isError: true,
    };
  }
});

// --- Global error handling ---
process.on("uncaughtException", (err) => {
  log(`ERROR: Uncaught exception: ${err.message}`);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  log(`ERROR: Unhandled rejection: ${reason instanceof Error ? reason.message : String(reason)}`);
});

// --- Start server ---
const transport = new StdioServerTransport();
await server.connect(transport);
log("Server started and listening on stdio.");
