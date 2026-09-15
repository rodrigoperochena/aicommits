// Git-related functions
import { randomUUID } from 'node:crypto';
import { promises as fsp } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { $ } from './sh';

export type StagedChange = {
  title: string;
  paths: string[];
};

function formatStatus(status: string): string {
  if (status.startsWith('R')) return 'renamed';
  if (status === 'A') return 'added';
  if (status === 'D') return 'deleted';
  if (status === 'M') return 'modified';
  if (status === 'T') return 'type changed';
  return status;
}

function uniquePaths(changes: StagedChange[]): string[] {
  return [...new Set(changes.flatMap((change) => change.paths))];
}

// list staged file changes
export async function getStagedChanges(): Promise<StagedChange[]> {
  const res = await $`git diff --cached --name-status --find-renames -z`.quiet();
  const fields = res.stdout.toString().split('\0').filter(Boolean);

  const changes: StagedChange[] = [];

  for (let index = 0; index < fields.length;) {
    const status = fields[index++];

    if (status.startsWith('R')) {
      const oldFilePath = fields[index++];
      const newFilePath = fields[index++];

      changes.push({
        title: `renamed: ${oldFilePath} → ${newFilePath}`,
        paths: [oldFilePath, newFilePath],
      });

      continue;
    }

    const filePath = fields[index++];

    changes.push({
      title: `${formatStatus(status)}: ${filePath}`,
      paths: [filePath],
    });
  }

  return changes;
}

// diff only for selected staged file changes
export async function getStagedDiffForChanges(changes: StagedChange[]): Promise<string> {
  const paths = uniquePaths(changes);

  if (!paths.length) return '';

  const res = await $`git diff --cached --find-renames -- ${paths}`.quiet();

  return res.stdout.toString();
}

// commit only selected file changes with a message
export async function commitWithMessageForChanges(
  message: string,
  changes: StagedChange[]
) {
  const selectedPaths = uniquePaths(changes);

  if (!selectedPaths.length) {
    throw new Error('No staged changes selected.');
  }

  const selectedPathSet = new Set(selectedPaths);

  // Get every currently staged path so we know which ones must stay
  // out of this particular commit.
  const allStagedChanges = await getStagedChanges();
  const unselectedPaths = uniquePaths(allStagedChanges).filter(
    (filePath) => !selectedPathSet.has(filePath)
  );

  // Snapshot the complete real index as a Git tree.
  //
  // git write-tree uses the index, not the working tree, so unstaged
  // changes cannot leak into this snapshot.
  const stagedTree = (await $`git write-tree`.quiet()).stdout.trim();

  const headExists = await hasHead();

  const temporaryIndex = path.join(
    os.tmpdir(),
    `aicommits-index-${randomUUID()}`
  );

  const messageFile = path.join(
    os.tmpdir(),
    `aicommits-message-${randomUUID()}.txt`
  );

  const summary = message.split('\n')[0];

  console.log(
    `\n📦 Committing ${changes.length} staged change(s): "${summary}"`
  );

  try {
    await fsp.writeFile(
      messageFile,
      message.trim() + '\n',
      'utf8'
    );

    await withGitIndex(temporaryIndex, async () => {
      // Populate the temporary index from the user's staged snapshot.
      await $`git read-tree ${stagedTree}`.quiet();

      if (unselectedPaths.length) {
        if (headExists) {
          // Replace unselected staged paths with their HEAD versions.
          // This affects only the temporary index.
          await $`git reset -q HEAD -- ${unselectedPaths}`.quiet();
        } else {
          // There is no HEAD during the repository's first commit,
          // so simply remove the unselected paths from the temp index.
          await $`git rm --cached -q -f --ignore-unmatch -- ${unselectedPaths}`.quiet();
        }
      }

      // No path arguments here.
      //
      // Normal `git commit` commits exactly what is in the temporary
      // index rather than reading current working-tree contents.
      await $`git commit -F ${messageFile}`.quiet();
    });

    // Reconcile the selected entries in the user's real index with
    // the commit that was just created. Working-tree files are untouched,
    // so any additional unstaged edits remain unstaged.
    await $`git reset -q HEAD -- ${selectedPaths}`.quiet();
  } finally {
    await Promise.all([
      fsp.rm(messageFile, { force: true }).catch(() => {}),
      fsp.rm(temporaryIndex, { force: true }).catch(() => {}),
      fsp.rm(`${temporaryIndex}.lock`, { force: true }).catch(() => {}),
    ]);
  }
}

async function hasHead(): Promise<boolean> {
  const result = await $`git rev-parse --verify --quiet HEAD`.nothrow();
  return result.exitCode === 0;
}

async function withGitIndex<T>(
  indexFile: string,
  callback: () => Promise<T>
): Promise<T> {
  const previousIndexFile = process.env.GIT_INDEX_FILE;
  process.env.GIT_INDEX_FILE = indexFile;

  try {
    return await callback();
  } finally {
    if (previousIndexFile === undefined) {
      delete process.env.GIT_INDEX_FILE;
    } else {
      process.env.GIT_INDEX_FILE = previousIndexFile;
    }
  }
}