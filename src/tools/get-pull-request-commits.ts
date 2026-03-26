import type { BitbucketClient } from "../bitbucket-client.js";
import type { BitbucketCommit } from "../types.js";

export async function getPullRequestCommits(
  client: BitbucketClient,
  args: { workspace: string; repo_slug: string; pull_request_id: number },
) {
  const commits = await client.getPaginated<BitbucketCommit>(
    `/repositories/${encodeURIComponent(args.workspace)}/${encodeURIComponent(args.repo_slug)}/pullrequests/${args.pull_request_id}/commits`,
  );
  return commits.map((c) => ({
    hash: c.hash,
    message: c.message,
    author_name: c.author.raw,
    date: c.date,
  }));
}
