import type { BitbucketClient } from "../bitbucket-client.js";
import type { BitbucketPullRequest } from "../types.js";

export async function getPullRequest(
  client: BitbucketClient,
  args: { workspace: string; repo_slug: string; pull_request_id: number },
) {
  const pr = await client.get<BitbucketPullRequest>(
    `/repositories/${encodeURIComponent(args.workspace)}/${encodeURIComponent(args.repo_slug)}/pullrequests/${args.pull_request_id}`,
  );
  return {
    title: pr.title,
    description: pr.description,
    author: pr.author.display_name,
    reviewers: pr.reviewers.map((r) => r.display_name),
    state: pr.state,
    draft: pr.draft ?? false,
    source_branch: pr.source.branch.name,
    destination_branch: pr.destination.branch.name,
    created_on: pr.created_on,
    updated_on: pr.updated_on,
    comment_count: pr.comment_count,
  };
}
