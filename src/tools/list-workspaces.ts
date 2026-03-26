import type { BitbucketClient } from "../bitbucket-client.js";
import type { BitbucketWorkspace } from "../types.js";

export async function listWorkspaces(client: BitbucketClient) {
  const workspaces = await client.getPaginated<BitbucketWorkspace>("/workspaces");
  return workspaces.map((w) => ({
    slug: w.slug,
    name: w.name,
    uuid: w.uuid,
  }));
}
