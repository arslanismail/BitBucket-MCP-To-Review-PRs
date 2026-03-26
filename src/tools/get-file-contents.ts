import type { BitbucketClient } from "../bitbucket-client.js";

export async function getFileContents(
  client: BitbucketClient,
  args: { workspace: string; repo_slug: string; commit: string; path: string },
) {
  const res = await client.getRaw(
    `/repositories/${encodeURIComponent(args.workspace)}/${encodeURIComponent(args.repo_slug)}/src/${encodeURIComponent(args.commit)}/${args.path}`,
  );

  const contentType = res.headers.get("Content-Type") ?? "";
  if (
    !contentType.startsWith("text/") &&
    !contentType.includes("json") &&
    !contentType.includes("xml") &&
    !contentType.includes("javascript") &&
    !contentType.includes("typescript")
  ) {
    return { content: "Binary file cannot be displayed", binary: true };
  }

  const content = await res.text();
  return { content, binary: false };
}
