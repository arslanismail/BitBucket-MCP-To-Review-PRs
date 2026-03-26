import type { BitbucketClient } from "../bitbucket-client.js";
import type { BitbucketDiffstatEntry } from "../types.js";

export async function getPullRequestDiffstat(
  client: BitbucketClient,
  args: { workspace: string; repo_slug: string; pull_request_id: number },
) {
  const entries = await client.getPaginated<BitbucketDiffstatEntry>(
    `/repositories/${encodeURIComponent(args.workspace)}/${encodeURIComponent(args.repo_slug)}/pullrequests/${args.pull_request_id}/diffstat`,
  );
  return entries.map((e) => ({
    filepath: e.new?.path ?? e.old?.path ?? "unknown",
    status: e.status,
    lines_added: e.lines_added,
    lines_removed: e.lines_removed,
  }));
}
