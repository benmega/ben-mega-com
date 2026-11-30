#!/usr/bin/env node
// Builds the staging site into dist/ for Cloudflare Pages. Zero dependencies:
// Node built-ins only, plus git.
//
// dist/ holds the files production publishes: the tracked files, minus the
// exclude list of the S3 sync in .github/workflows/deploy.yml, which is read
// from that file so the two cannot drift apart. Two staging-only files are
// added: _headers keeps search engines out, and 404.html makes Cloudflare
// Pages answer 404 for unknown paths instead of serving the home page.
//
// Usage: node scripts/build-staging.mjs [--root <dir>]
// See scripts/README.md.

import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const OUTPUT_DIR = 'dist';
export const WORKFLOW = '.github/workflows/deploy.yml';

export const HEADERS = '/*\n  X-Robots-Tag: noindex\n';

export const NOT_FOUND_PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="robots" content="noindex" />
    <title>Not found</title>
  </head>
  <body>
    <p>Not found. <a href="/">Home</a></p>
  </body>
</html>
`;

/**
 * Reads the --exclude patterns of the one "aws s3 sync" command in the deploy
 * workflow. Throws on anything it does not understand: guessing here would
 * publish files that production keeps private.
 */
export function readExcludes(workflowText) {
  const commands = workflowText
    .replace(/\r\n/g, '\n')
    .replace(/^[ \t]*#.*$/gm, '')
    .replace(/\\\n/g, ' ')
    .split('\n')
    .filter(line => /\baws\s+s3\s+sync\b/.test(line));
  if (commands.length !== 1) {
    throw new Error(`expected one "aws s3 sync" command in ${WORKFLOW}, found ${commands.length}`);
  }
  const [command] = commands;
  if (/\s--include\b/.test(command)) {
    throw new Error(`--include in ${WORKFLOW} is not supported by the staging build`);
  }
  const flags = command.match(/\s--exclude\b/g) ?? [];
  const patterns = [...command.matchAll(/\s--exclude(?:\s+|=)(?:"([^"]*)"|'([^']*)'|([^\s"']+))/g)].map(
    match => match[1] ?? match[2] ?? match[3]
  );
  if (patterns.length === 0 || patterns.length !== flags.length) {
    throw new Error(`could not read the --exclude list in ${WORKFLOW}`);
  }
  return patterns;
}

/**
 * An AWS CLI filter pattern as a RegExp. It is matched against the whole path
 * below the site root, case matters, and * and ? also match "/".
 */
export function excludeToRegExp(pattern) {
  const source = pattern.replace(/\[(!?)([^\]]+)\]|\*|\?|[.+^${}()|[\]\\]/g, (token, negate, set) => {
    if (set !== undefined) return `[${negate ? '^' : ''}${set.replace(/[\\^]/g, '\\$&')}]`;
    if (token === '*') return '.*';
    if (token === '?') return '.';
    return `\\${token}`;
  });
  return new RegExp(`^${source}$`, 's');
}

export function publishedFiles(files, excludes) {
  const patterns = excludes.map(excludeToRegExp);
  return files.filter(file => !patterns.some(pattern => pattern.test(file)));
}

function trackedFiles(rootDir) {
  const result = spawnSync('git', ['ls-files', '-z'], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`git ls-files failed: ${result.error?.message ?? result.stderr}`);
  }
  return result.stdout.split('\0').filter(Boolean);
}

/** Replaces dist/ with a fresh copy of the site. Returns the copied paths. */
export function buildSite(rootDir) {
  const excludes = readExcludes(readFileSync(path.join(rootDir, WORKFLOW), 'utf8'));
  // dist/ is left out even if the workflow stops saying so, so that a build
  // never copies itself.
  const files = publishedFiles(trackedFiles(rootDir), [...excludes, `${OUTPUT_DIR}/*`]);
  if (!files.includes('index.html')) throw new Error('index.html is not among the files to publish');

  const out = path.join(rootDir, OUTPUT_DIR);
  rmSync(out, { recursive: true, force: true });
  for (const file of files) {
    const target = path.join(out, file);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(rootDir, file), target);
  }
  writeFileSync(path.join(out, '_headers'), HEADERS);
  if (!files.includes('404.html')) writeFileSync(path.join(out, '404.html'), NOT_FOUND_PAGE);
  return files;
}

function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    const self = realpathSync(fileURLToPath(import.meta.url));
    const entry = realpathSync(process.argv[1]);
    return process.platform === 'win32' ? self.toLowerCase() === entry.toLowerCase() : self === entry;
  } catch {
    return false;
  }
}

function main(argv) {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  let rootDir = path.resolve(scriptDir, '..');
  if (argv.length === 2 && argv[0] === '--root') rootDir = path.resolve(argv[1]);
  else if (argv.length !== 0) {
    console.error('Usage: node scripts/build-staging.mjs [--root <dir>]');
    return 2;
  }

  // Same step, same strictness as the production deploy.
  const updater = path.join(scriptDir, 'update-galleries.mjs');
  const galleries = spawnSync(process.execPath, [updater, '--strict', '--root', rootDir], {
    stdio: 'inherit',
  });
  if (galleries.status !== 0) {
    console.error('error: gallery update failed, nothing built');
    return galleries.status ?? 2;
  }

  const files = buildSite(rootDir);
  console.log(`Staging site built in ${OUTPUT_DIR}/: ${files.length} files.`);
  return 0;
}

if (isMainModule()) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(`error: ${err.message}`);
    process.exitCode = 2;
  }
}
