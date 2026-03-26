import type { BitbucketClient } from "../bitbucket-client.js";
import type { BitbucketPullRequest } from "../types.js";

export async function listPullRequests(
  client: BitbucketClient,
  args: { workspace: string; repo_slug: string; state?: string },
) {
  const state = args.state ?? "OPEN";
  const prs = await client.getPaginated<BitbucketPullRequest>(
    `/repositories/${encodeURIComponent(args.workspace)}/${encodeURIComponent(args.repo_slug)}/pullrequests`,
    { state },
  );
  return prs.map((pr) => ({
    id: pr.id,
    title: pr.title,
    author_display_name: pr.author.display_name,
    source_branch: pr.source.branch.name,
    destination_branch: pr.destination.branch.name,
    state: pr.state,
    created_on: pr.created_on,
  }));
}
