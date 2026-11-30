# scripts

## update-galleries.mjs

Keeps every screenshot gallery on the site in sync with the image files on
disk. Plain Node, no packages to install. The deploy workflow uses Node 24.

    node scripts/update-galleries.mjs            # update, one line per gallery
    node scripts/update-galleries.mjs --check    # write nothing, exit 1 if stale
    node scripts/update-galleries.mjs --quiet    # silent unless something changed
    node scripts/update-galleries.mjs --strict   # for the deploy, see below

Two more options: `--list` writes nothing and prints `page`, `folder` and
`image`, separated by tabs, for every image the galleries list (the git hook
uses it), and `--root <dir>` works on another site folder instead of the one
above `scripts/`. `--help` prints the usage. The exit code is 0 when all is
well, 1 when `--check` finds a stale file and 2 on an error, which includes a
refusal by `--strict`.

It reads every `*.html` file in the repository root, skipping the `live_*`
snapshots. For each `.btn-gallery` button that has a `data-gallery-dir`
attribute it rewrites that button's `data-images` attribute with the images in
the folder. Nothing else in the file changes: same line endings, same
attribute order, same bytes everywhere else. Running it twice changes nothing
the second time.

- Images are `png`, `jpg`, `jpeg`, `gif` and `webp` files directly in the
  folder. Subfolders are not searched.
- Order is natural and ignores case, so `shot_2.png` comes before
  `shot_10.png`. Name the files in the order they should appear.
- `logo.*`, `*.ico` and `*.svg` are left out by default.
- A missing or empty folder is not an error. The list becomes empty and a
  warning is printed. The stylesheet hides a gallery button whose list is
  empty, so the button appears by itself once the folder has images.
- Buttons without `data-gallery-dir` are never touched. That covers
  hand-written `data-images` lists and the galleries loaded from GitHub with
  `data-repo`.

The paths in the list are built from the names on disk, not from the text of
the attribute:

- Letter case follows the disk. `data-gallery-dir="Assets/Shots"` for a folder
  named `assets/shots` lists `assets/shots/...` and prints a warning, on
  Windows and on the Linux deploy runner alike. Correct the attribute when you
  see that warning.
- `assets//shots` and `assets/x/../shots` are written as `assets/shots`.
- `#`, `%` and `?` in folder and file names are encoded. Names with a comma
  cannot be listed, because the lightbox splits the list on commas. They are
  skipped with a warning.
- The folder must be inside the site. A link or junction that leads outside
  of it is refused.

## Add a gallery to a card

1. Put the screenshots in a folder under `assets/`.
2. Add the button to the card's `project-links`, one attribute per line:

   ```html
   <button
     class="btn btn-secondary btn-gallery"
     data-title="My Project Screenshots"
     data-gallery-dir="assets/my-project"
   >
     Screenshots
   </button>
   ```

3. Run `node scripts/update-galleries.mjs`. It adds the `data-images` line
   below `data-gallery-dir`.

To choose what is left out, add `data-gallery-exclude` with a comma separated
list of patterns. Only `*` is special, and the patterns are matched against
file names. The attribute replaces the default list, so repeat `logo.*` if the
folder has a logo:

    data-gallery-exclude="logo.*, *-draft.png"

An empty `data-gallery-exclude=""` turns the default exclusions off.

## Run it on every commit

Enable the versioned hook once per clone:

    git config core.hooksPath .githooks

From then on `.githooks/pre-commit` runs the updater before each commit. When
the updater changed a root `*.html` file during that commit, the hook stages
the file, so `git add assets/my-project` followed by `git commit` records the
new screenshots and the new list together.

The hook stages a page only when that cannot put anything into the commit
that you did not choose. In these cases the page is updated on disk, a line
says why it was not staged, and you stage it yourself:

- The page has other unstaged changes, or is not tracked yet.
- The commit is a partial one: `git commit <paths>` or `git commit --only`.
  Such a commit holds the named paths and nothing else.
- The list names images that are not part of the commit, for example
  screenshots that are still untracked. Keep work in progress out of the
  gallery folders, or stage the images together with the page.

The hook only stages what the updater changed during the commit. A page that
was brought up to date before the commit, by the capture script or by running
the updater by hand, is already changed on disk, so the hook has nothing to
stage. Stage it with the images: `git add assets/my-project index.html`. If
you forget, the hook prints a reminder when the commit contains images of a
gallery folder while the page has unstaged changes.

- The hook never blocks a commit. Without Node it prints a warning and lets
  the commit through.
- Git on macOS and Linux runs a hook only when the file is executable, and
  `.githooks/pre-commit` is tracked without that bit (mode 100644). After
  cloning there, run `chmod +x .githooks/pre-commit`. A Windows clone does not
  record the bit by itself: `git add --chmod=+x .githooks/pre-commit` stores
  it in the repository, so later clones get it.

## Branches

Work moves in one direction: `working` → `master` → `prod`.

| Branch | Role | Published to |
| --- | --- | --- |
| `working` | day-to-day changes | nowhere |
| `master` | staging | Cloudflare Pages, `*.pages.dev` |
| `prod` | production | benmega.com (S3 and CloudFront) |

Merge `working` into `master` to put a change on staging. When it looks right
there, merge `master` into `prod` to publish it. Only a push to `prod`
deploys benmega.com.

## Staging

Cloudflare Pages builds every push to `master` with its Git integration, so
GitHub holds no Cloudflare token. Project settings:

| Setting | Value |
| --- | --- |
| Production branch | `master` |
| Automatic preview deployments | none |
| Framework preset | none |
| Build command | `node scripts/build-staging.mjs` |
| Build output directory | `dist` |

"Production branch" is the Pages name for the branch it publishes at the main
address; here that is the staging site. The Node version comes from
`.node-version`.

`build-staging.mjs` runs the gallery updater with `--strict`, then copies into
`dist/` the tracked files that the S3 sync would publish. It reads the
`--exclude` list from `.github/workflows/deploy.yml`, so a file is left out
of both sites in one place. Add anything new at the repository root that is not
part of the site to that list. Files that git does not track are not copied.

The build adds two files that exist on staging only:

- `_headers` sends `X-Robots-Tag: noindex`, which keeps staging out of search
  engines.
- `404.html` makes unknown paths answer 404. Without it Pages serves the home
  page for them.

## Production deploy

The deploy workflow runs `node scripts/update-galleries.mjs --strict` before
the S3 sync, so the published pages are current even when the hook was
skipped. The workflow, [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml),
runs on every push to the `prod` branch. The sync and the AWS settings are
described in the [main README](../README.md#deploy).

- Warnings appear as annotations on the workflow run. The updater prints them
  in that form whenever `GITHUB_ACTIONS` is `true`.
- With `--strict` a gallery that lists images in the committed page must not
  end up empty. If its folder is missing from the checkout the page is left
  as it is, the updater exits with code 2, and nothing is published. A gallery
  whose list is empty already, like a new card that waits for its first
  screenshots, passes with a warning.

## Image sizes

Keep the site's images in WebP. The updater lists whatever it finds, so a PNG
left next to a WebP copy of itself shows up twice in the gallery.

- Gallery screenshots: at most 1920 pixels on the longer side (phone
  screenshots stay at their own size), quality 88.
- Card images: smaller copies in the folder's `thumbs/` subfolder, quality 85,
  named `<screenshot>-<width>.webp`. `index.html` lists them in each image's
  `srcset`. When you replace a screenshot that a card shows, remake its copies,
  and update `width` and `height` on the `<img>` if the shape changed.
- Logos: 192 pixels wide, quality 90.

With ImageMagick, for one screenshot and one card copy:

    magick shot.png -resize "1920x1920>" -quality 88 shot.webp
    magick shot.png -resize "640x>" -quality 85 thumbs/shot-640.webp

## Pop Supply screenshots

The Pop Supply card reads `assets/pop-supply`: webp screenshots of
popsupply.com, named in display order. The card's logo sits in
`assets/pop-supply/brand`, a subfolder, so it stays out of the gallery. It
is a copy of `src/assets/pop-supply-logo-mark.webp` in the pop-supply
repository. The home screenshot doubles as the placeholder the live window
shows until popsupply.com has loaded.

To refresh the gallery, replace the screenshots, run
`node scripts/update-galleries.mjs`, and commit the images with the page:
`git add assets/pop-supply index.html`.

## Tests

Run from the repository root:

    node --test scripts/

The self-tests work in temporary folders and never change the site. The tests
of the git hook and of the staging build make throwaway repositories in the
temporary folder and are skipped when git is not installed.
`scripts/package.json` exists only so that this command finds
`all-tests.mjs`, which loads the test files, on Node 22 and later. It has no
dependencies.
