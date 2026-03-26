/**
 * Shared TypeScript types for Bitbucket Cloud REST API v2.0 responses.
 */

/** Paginated response envelope from Bitbucket API */
export interface BitbucketPaginatedResponse<T> {
  values: T[];
  next?: string; // URL for next page, absent on last page
  previous?: string; // URL for previous page, absent on first page
  page?: number;
  pagelen?: number; // Number of objects on the current page (10-100)
  size?: number; // Total number of objects in the collection
}

/** GET /2.0/workspaces → values[] */
export interface BitbucketWorkspace {
  slug: string;
  name: string;
  uuid: string;
}

/** GET /2.0/repositories/{workspace} → values[] */
export interface BitbucketRepository {
  slug: string;
  name: string;
  full_name: string; // "{workspace}/{repo_slug}"
  description: string;
  language: string;
}

/** GET /2.0/repositories/{workspace}/{repo_slug}/pullrequests → values[] */
export interface BitbucketPullRequest {
  id: number;
  title: string;
  description: string;
  state: "OPEN" | "MERGED" | "DECLINED" | "SUPERSEDED";
  draft?: boolean; // true if PR is a draft (added March 2025, drafts always have state "OPEN")
  author: { display_name: string };
  source: { branch: { name: string } };
  destination: { branch: { name: string } };
  reviewers: Array<{ display_name: string }>;
  created_on: string; // ISO 8601
  updated_on: string; // ISO 8601
  comment_count: number;
}

/** GET .../pullrequests/{id}/diffstat → values[] */
export interface BitbucketDiffstatEntry {
  type: string;
  status: "added" | "removed" | "modified" | "renamed";
  old?: { path: string };
  new?: { path: string };
  lines_added: number;
  lines_removed: number;
}

/** GET .../pullrequests/{id}/comments → values[] */
export interface BitbucketComment {
  id: number;
  content: { raw: string };
  user: { display_name: string };
  created_on: string;
  inline?: {
    path: string;
    from?: number; // line number in old file
    to?: number; // line number in new file
  };
}

/** GET .../pullrequests/{id}/commits → values[] */
export interface BitbucketCommit {
  hash: string;
  message: string;
  author: { raw: string }; // "Name <email>"
  date: string; // ISO 8601
}
