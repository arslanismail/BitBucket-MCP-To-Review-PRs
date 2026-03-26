import type { BitbucketClient } from "../bitbucket-client.js";
import type { BitbucketComment } from "../types.js";

export async function getPullRequestComments(
  client: BitbucketClient,
  args: { workspace: string; repo_slug: string; pull_request_id: number },
) {
  const comments = await client.getPaginated<BitbucketComment>(
    `/repositories/${encodeURIComponent(args.workspace)}/${encodeURIComponent(args.repo_slug)}/pullrequests/${args.pull_request_id}/comments`,
  );
  return comments.map((c) => ({
    author_display_name: c.user.display_name,
    content_raw: c.content.raw,
    created_on: c.created_on,
    ...(c.inline
      ? { inline: { path: c.inline.path, from: c.inline.from, to: c.inline.to } }
      : {}),
  }));
}
