// Tests for build-staging.mjs. Run from the repository root with:
//   node --test scripts/
// Builds happen in temporary repositories; the real site is only read.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { HEADERS, WORKFLOW, excludeToRegExp, publishedFiles, readExcludes } from './build-staging.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(HERE, 'build-staging.mjs');
const REAL_WORKFLOW = readFileSync(path.join(HERE, '..', WORKFLOW), 'utf8');
const hasGit = spawnSync('git', ['--version']).status === 0;

const workflow = (flags, extra = '') => `jobs:
  deploy:
    steps:
      # aws s3 sync in a comment is not a command: --exclude "index.html"
      - run: |
          aws s3 sync . s3://example --delete \\
            ${flags.join(' \\\n            ')}
${extra}`;

/** A temporary git repository. `files` are tracked, `untracked` are not. */
function makeRepo(t, files, untracked = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'staging-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = entries => {
    for (const [name, content] of Object.entries(entries)) {
      const target = path.join(root, name);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
  };
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: root }).status, 0, args.join(' '));
  write(files);
  git('init', '-q');
  git('add', '-A');
  write(untracked);
  return root;
}

const build = root => spawnSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8' });

test('excludes are read from the sync command, whatever the line endings', () => {
  const text = workflow(['--exclude ".git/*"', "--exclude 'a b'", '--exclude=c.txt']);
  assert.deepEqual(readExcludes(text), ['.git/*', 'a b', 'c.txt']);
  assert.deepEqual(readExcludes(text.replace(/\n/g, '\r\n')), ['.git/*', 'a b', 'c.txt']);
});

test('a workflow that cannot be read stops the build', () => {
  assert.throws(() => readExcludes('jobs: {}\n'), /found 0/);
  assert.throws(() => readExcludes(workflow([])), /--exclude/);
  assert.throws(() => readExcludes(workflow(['--exclude "unclosed'])), /--exclude/);
  assert.throws(() => readExcludes(workflow(['--exclude "a"', '--include "b"'])), /--include/);
  assert.throws(
    () => readExcludes(workflow(['--exclude "a"'], '      - run: aws s3 sync x s3://y\n')),
    /found 2/
  );
});

test('exclude patterns match like the AWS CLI', () => {
  assert.ok(excludeToRegExp('scripts/*').test('scripts/deep/file.mjs'));
  assert.ok(excludeToRegExp('*.gitkeep').test('assets/x/.gitkeep'));
  assert.ok(excludeToRegExp('README.md').test('README.md'));
  assert.ok(!excludeToRegExp('README.md').test('assets/README.md'));
  assert.ok(!excludeToRegExp('README.md').test('readme.md'));
  assert.ok(!excludeToRegExp('package.json').test('packageXjson'));
  assert.ok(excludeToRegExp('shot_?.png').test('shot_1.png'));
  assert.ok(excludeToRegExp('shot_[!2].png').test('shot_1.png'));
  assert.ok(!excludeToRegExp('shot_[!2].png').test('shot_2.png'));
});

test('the real workflow keeps repository files and the staging build private', () => {
  const excludes = readExcludes(REAL_WORKFLOW);
  const secret = [
    'README.md',
    'package.json',
    'package-lock.json',
    '.gitignore',
    '.node-version',
    '.github/workflows/deploy.yml',
    '.githooks/pre-commit',
    'scripts/README.md',
    'scripts/build-staging.mjs',
    'dist/_headers',
    'dist/404.html',
    'dist/index.html',
  ];
  const site = ['index.html', 'styles.css', 'script.js', 'assets/logo.ico'];
  assert.deepEqual(publishedFiles([...secret, ...site], excludes), site);
});

test('only a push to prod deploys production', () => {
  const trigger = REAL_WORKFLOW.replace(/\r\n/g, '\n').match(/^on:\n((?:[ \t]+.*\n|\n)+)/m)?.[1];
  assert.equal(trigger?.trim().replace(/\s+/g, ' '), 'push: branches: - prod');
});

test('build copies the published files and adds the staging files', { skip: !hasGit }, t => {
  const root = makeRepo(
    t,
    {
      [WORKFLOW]: REAL_WORKFLOW,
      'index.html':
        '<button class="btn-gallery" data-gallery-dir="assets/demo">Screenshots</button>\n',
      'assets/demo/shot_1.png': 'x',
      'README.md': 'private',
      'package.json': '{}',
      'scripts/tool.mjs': '',
    },
    { 'notes.txt': 'untracked', 'dist/stale.txt': 'from an earlier build' }
  );
  const result = build(root);
  assert.equal(result.status, 0, result.stderr);

  const out = name => path.join(root, 'dist', name);
  assert.match(readFileSync(out('index.html'), 'utf8'), /data-images="assets\/demo\/shot_1.png"/);
  assert.ok(existsSync(out('assets/demo/shot_1.png')));
  assert.equal(readFileSync(out('_headers'), 'utf8'), HEADERS);
  assert.ok(existsSync(out('404.html')));
  for (const name of ['README.md', 'package.json', 'scripts', '.github', 'notes.txt', 'stale.txt']) {
    assert.ok(!existsSync(out(name)), name);
  }
  assert.ok(!existsSync(path.join(root, '_headers')));
});

test('a gallery that lost its images stops the build', { skip: !hasGit }, t => {
  const root = makeRepo(t, {
    [WORKFLOW]: REAL_WORKFLOW,
    'index.html':
      '<button class="btn-gallery" data-gallery-dir="assets/gone" data-images="assets/gone/a.png">S</button>\n',
  });
  const result = build(root);
  assert.equal(result.status, 2);
  assert.ok(!existsSync(path.join(root, 'dist')));
});
