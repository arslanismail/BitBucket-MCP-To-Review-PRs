import type { BitbucketClient } from "../bitbucket-client.js";
import type { BitbucketRepository } from "../types.js";

export async function listRepositories(
  client: BitbucketClient,
  args: { workspace: string },
) {
  const repos = await client.getPaginated<BitbucketRepository>(
    `/repositories/${encodeURIComponent(args.workspace)}`,
  );
  return repos.map((r) => ({
    slug: r.slug,
    name: r.name,
    full_name: r.full_name,
    description: r.description,
    language: r.language,
  }));
}
