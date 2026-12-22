import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { matchesHold, readHolds } from "../scripts/hold-check.mts";

/* Runs the hold check the way Cloudflare does: main's copy, in a clone of the branch. */

const HOLDS = "# Held\n/.github/ @owner\n/scripts/ @owner\n/src/data/ @owner\n/src/middleware.ts @owner\n/src/pages/*/letter.astro @owner\n";
const folders: string[] = [];

const run = (cwd: string, command: string, args: string[], env: Record<string, string> = {}) =>
  spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "",
      HOME: cwd,
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_AUTHOR_NAME: "Test",
      GIT_AUTHOR_EMAIL: "test@example.org",
      GIT_COMMITTER_NAME: "Test",
      GIT_COMMITTER_EMAIL: "test@example.org",
      ...env,
    },
  });

const git = (cwd: string, ...args: string[]) => {
  const { status, stdout, stderr } = run(cwd, "git", args);
  assert.equal(status, 0, `git ${args.join(" ")}: ${stderr}`);
  return stdout.trim();
};

const write = (cwd: string, path: string, text: string) => {
  mkdirSync(dirname(join(cwd, path)), { recursive: true });
  writeFileSync(join(cwd, path), text);
};

const commit = (cwd: string, message: string) => {
  git(cwd, "add", "-A");
  git(cwd, "commit", "-qm", message);
};

/** A repository with `main`, and a branch changed by `change`. */
const setup = (change: (repo: string) => void, codeowners = HOLDS) => {
  const root = mkdtempSync(join(tmpdir(), "hold-"));
  folders.push(root);
  const repo = join(root, "repo");
  mkdirSync(repo);
  git(repo, "init", "-qb", "main");
  write(repo, ".github/CODEOWNERS", codeowners);
  mkdirSync(join(repo, "scripts"));
  copyFileSync("scripts/hold-check.mts", join(repo, "scripts/hold-check.mts"));
  write(repo, "src/data/heat.json", '{ "a": 1 }\n');
  write(repo, "src/middleware.ts", "export {};\n");
  write(repo, "src/styles.css", "a {}\n");
  commit(repo, "first");
  git(repo, "checkout", "-qb", "work");
  change(repo);
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "--allow-empty", "-m", "work");
  return { root, repo };
};

const check = ({ root, repo }: { root: string; repo: string }, options: { depth?: number; branch?: string; commit?: string } = {}) => {
  const clone = join(root, `clone-${folders.length}-${Math.random().toString(36).slice(2)}`);
  const depth = options.depth ? ["--depth", String(options.depth)] : [];
  git(root, "clone", "-q", ...depth, "--branch", options.branch ?? "work", `file://${repo}`, clone);
  const script = join(root, "hold-check.mts");
  writeFileSync(script, git(repo, "show", "main:scripts/hold-check.mts"));
  const { status, stdout, stderr } = run(clone, process.execPath, [script], {
    WORKERS_CI_COMMIT_SHA: options.commit ?? git(clone, "rev-parse", "HEAD"),
  });
  return { status, output: stdout + stderr };
};

after(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

describe("hold check", () => {
  it("lets an ordinary change through", () => {
    const { status, output } = check(setup((repo) => write(repo, "src/styles.css", "b {}\n")));
    assert.equal(status, 0, output);
    assert.match(output, /No held path changed/);
  });

  it("holds an edit, a new file, and a match on *", () => {
    for (const path of ["src/data/heat.json", "src/data/new/leak.json", "src/middleware.ts", "src/pages/b1/letter.astro"]) {
      const { status, output } = check(setup((repo) => write(repo, path, "changed\n")));
      assert.equal(status, 1, path);
      assert.ok(output.includes(JSON.stringify(path)), output);
    }
  });

  it("holds a held file that is deleted, or moved out of its folder", () => {
    assert.equal(check(setup((repo) => rmSync(join(repo, "src/middleware.ts")))).status, 1);
    const moved = check(setup((repo) => git(repo, "mv", "src/data/heat.json", "src/heat.json")));
    assert.equal(moved.status, 1);
    assert.match(moved.output, /src\/data\/heat\.json/);
  });

  it("holds a change made in an earlier commit, and one hidden in a merge from main", () => {
    assert.equal(
      check(setup((repo) => {
        write(repo, "src/data/heat.json", "changed\n");
        commit(repo, "held change");
        write(repo, "src/styles.css", "b {}\n");
      })).status,
      1
    );
    const merged = check(setup((repo) => {
      git(repo, "checkout", "-q", "main");
      write(repo, "src/styles.css", "c {}\n");
      commit(repo, "main moves on");
      git(repo, "checkout", "-q", "work");
      write(repo, "notes.md", "note\n");
      commit(repo, "ordinary");
      git(repo, "merge", "-q", "--no-commit", "--no-ff", "main");
      write(repo, "src/data/heat.json", "changed\n");
    }));
    assert.equal(merged.status, 1);
  });

  it("does not hold a branch for held changes that main made", () => {
    const { status, output } = check(setup((repo) => {
      git(repo, "checkout", "-q", "main");
      write(repo, "src/data/heat.json", "main changed it\n");
      commit(repo, "main moves on");
      git(repo, "checkout", "-q", "work");
      write(repo, "src/styles.css", "b {}\n");
    }));
    assert.equal(status, 0, output);
  });

  it("uses main's list and main's script when a branch changes them", () => {
    const { status, output } = check(setup((repo) => {
      write(repo, ".github/CODEOWNERS", "/nothing/ @owner\n");
      write(repo, "scripts/hold-check.mts", "process.exitCode = 0;\n");
      write(repo, "src/data/heat.json", "changed\n");
    }));
    assert.equal(status, 1);
    assert.match(output, /3 held paths/);
  });

  it("reads the whole history when Cloudflare copies only the last commit", () => {
    const branch = setup((repo) => {
      write(repo, "src/data/heat.json", "changed\n");
      commit(repo, "held change");
      write(repo, "src/styles.css", "b {}\n");
    });
    const { status, output } = check(branch, { depth: 1 });
    assert.equal(status, 1);
    assert.match(output, /src\/data\/heat\.json/);
    assert.equal(check(setup((repo) => write(repo, "src/styles.css", "b {}\n")), { depth: 1 }).status, 0);
  });

  it("passes on main itself", () => {
    assert.equal(check(setup(() => undefined), { branch: "main" }).status, 0);
  });

  it("fails when it cannot tell what changed", () => {
    const unrelated = check(setup((repo) => {
      git(repo, "checkout", "-q", "--orphan", "other");
      git(repo, "commit", "-qm", "unrelated history");
      git(repo, "branch", "-qD", "work");
      git(repo, "checkout", "-qb", "work");
    }));
    assert.equal(unrelated.status, 1);
    assert.match(unrelated.output, /Could not check this branch/);

    const plain = (repo: string) => write(repo, "src/styles.css", "b {}\n");
    assert.equal(check(setup(plain), { commit: "0".repeat(40) }).status, 1);
    assert.equal(check(setup(plain, "# nothing held\n")).status, 1);
    assert.equal(check(setup(plain, "/src/**/key.ts @owner\n")).status, 1);
  });

  it("can read every path in the real list", () => {
    const holds = readHolds(readFileSync(".github/CODEOWNERS", "utf8"));
    assert.ok(holds.some(({ pattern }) => matchesHold(pattern, "scripts/hold-check.mts")));
    assert.ok(!holds.some(({ pattern }) => matchesHold(pattern, "README.md")));
  });
});
