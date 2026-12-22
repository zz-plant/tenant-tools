import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/*
 * Fails when a branch changes a path that waits for the owner (.github/CODEOWNERS).
 *
 * The Cloudflare project "tenant-tools-hold" runs this on every push. GitHub needs its check to
 * merge, so auto-merge waits, and the owner merges by hand (README.md, "Merging"). GitHub's own
 * "review from code owners" does not hold anything here: it does not ask an owner to review a pull
 * request that the same owner opened.
 *
 * - Cloudflare takes this file from main, and this file reads the list from main. A pull request
 *   that edits either one is judged by the old copy.
 * - It uses Node only. It installs nothing and runs no code from the branch.
 * - If it cannot tell what changed, it fails. A failed check holds the pull request.
 */

const MAIN = "refs/hold/main";

/** A step that did not work. The branch is held. */
export class HoldError extends Error {}

export type Git = (args: string[]) => string;

/** The part of CODEOWNERS syntax this repo uses: rooted paths, `*` in one segment, and folders ending in "/". */
export const readHolds = (codeowners: string) => {
  const holds = codeowners
    .split("\n")
    .map((line) => line.replace(/#.*$/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const [pattern, ...owners] = line.split(/\s+/);
      return { pattern, owners };
    });
  if (holds.length === 0) {
    throw new HoldError("The list of held paths on main is empty.");
  }
  for (const { pattern } of holds) {
    if (!pattern.startsWith("/") || /[![\]?\\]|\*\*/.test(pattern)) {
      throw new HoldError(`This check cannot read the held path "${pattern}".`);
    }
  }
  return holds;
};

export const matchesHold = (pattern: string, path: string) => {
  const body = pattern
    .slice(1)
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join("[^/]*");
  // A pattern with no "/" at the end also holds a folder of that name, as on GitHub.
  return new RegExp(pattern.endsWith("/") ? `^${body}` : `^${body}(?:/|$)`, "s").test(path);
};

/** Paths a branch adds, edits, renames, or deletes, compared with where it left main. */
export const changedPaths = (git: Git) => {
  const base = git(["merge-base", MAIN, "HEAD"]).trim();
  if (!/^[0-9a-f]{40,64}$/.test(base)) {
    throw new HoldError("Could not find where this branch left main.");
  }
  // --no-renames lists a renamed file as its old path and its new path, so moving a file out of a
  // held folder is held too. -z keeps unusual file names whole.
  return git(["diff", "--no-renames", "--no-ext-diff", "--ignore-submodules=none", "--name-only", "-z", base, "HEAD"])
    .split("\0")
    .filter(Boolean);
};

export const heldPaths = (git: Git, expectedCommit?: string) => {
  if (git(["rev-parse", "--is-shallow-repository"]).trim() === "true") {
    git(["fetch", "--quiet", "--unshallow", "origin"]);
  }
  git(["fetch", "--quiet", "--no-tags", "origin", `+refs/heads/main:${MAIN}`]);
  const head = git(["rev-parse", "HEAD"]).trim();
  if (expectedCommit && head !== expectedCommit) {
    throw new HoldError(`Cloudflare asked for commit ${expectedCommit}, but the files are from ${head}.`);
  }
  const holds = readHolds(git(["show", `${MAIN}:.github/CODEOWNERS`]));
  return changedPaths(git).filter((path) => holds.some(({ pattern }) => matchesHold(pattern, path)));
};

/** Returns the exit code for the build: 0 lets the pull request merge by itself. */
export const holdCheck = (git: Git, log: (line: string) => void, expectedCommit?: string) => {
  try {
    const held = heldPaths(git, expectedCommit);
    if (held.length === 0) {
      log("No held path changed. This can merge by itself when the tests pass.");
      return 0;
    }
    log(`This waits for the owner. It changes ${held.length === 1 ? "a held path" : `${held.length} held paths`}:`);
    held.forEach((path) => log(`  ${JSON.stringify(path)}`));
    log("After reading it, the owner merges it on GitHub with \"Bypass requirements\". The list is .github/CODEOWNERS.");
  } catch (error) {
    log(`Could not check this branch, so it waits for the owner. ${error instanceof Error ? error.message : error}`);
  }
  return 1;
};

const runGit: Git = (args) => {
  const { status, stdout, stderr, error } = spawnSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (error || status !== 0) {
    throw new HoldError(`git ${args[0]} failed. ${error?.message ?? stderr.trim()}`);
  }
  return stdout;
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = holdCheck(runGit, (line) => console.log(line), process.env.WORKERS_CI_COMMIT_SHA);
}
