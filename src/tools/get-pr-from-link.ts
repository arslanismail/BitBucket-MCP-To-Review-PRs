import type { BitbucketClient } from "../bitbucket-client.js";
import { getPullRequest } from "./get-pull-request.js";
import { getPullRequestDiff } from "./get-pull-request-diff.js";
import { getPullRequestDiffstat } from "./get-pull-request-diffstat.js";

const PR_URL_RE =
  /^https?:\/\/bitbucket\.org\/([^/]+)\/([^/]+)\/pull-requests\/(\d+)/;

export async function getPrFromLink(
  client: BitbucketClient,
  args: { url: string },
) {
  // Strip trailing slashes and query params before matching
  const cleaned = args.url.split("?")[0].replace(/\/+$/, "");
  const match = cleaned.match(PR_URL_RE);

  if (!match) {
    throw new Error(
      "Invalid Bitbucket PR URL format. Expected: https://bitbucket.org/{workspace}/{repo}/pull-requests/{id}",
    );
  }

  const [, workspace, repo_slug, idStr] = match;
  const pull_request_id = parseInt(idStr, 10);
  const params = { workspace, repo_slug, pull_request_id };

  const [pull_request, diff, diffstat] = await Promise.all([
    getPullRequest(client, params),
    getPullRequestDiff(client, params),
    getPullRequestDiffstat(client, params),
  ]);

  return { pull_request, diff, diffstat };
}
