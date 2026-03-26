import type { BitbucketClient } from "../bitbucket-client.js";

export async function getPullRequestDiff(
  client: BitbucketClient,
  args: { workspace: string; repo_slug: string; pull_request_id: number },
) {
  const res = await client.getRaw(
    `/repositories/${encodeURIComponent(args.workspace)}/${encodeURIComponent(args.repo_slug)}/pullrequests/${args.pull_request_id}/diff`,
  );
  let diff = await res.text();
  let truncated = false;

  if (diff.length > client.maxDiffSize) {
    diff = diff.slice(0, client.maxDiffSize);
    truncated = true;
  }

  return { diff, truncated };
}
