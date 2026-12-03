# Ben Mega

### CS Teacher & Full-Stack Developer

> *Making programming accessible*

## Featured Projects

### Pop Supply
Website for a Denver insulation distributor, in daily use by contractors and crews. Live product catalog, shop-by-job guides, a spray foam calculator and full Spanish translation.
- **Tech**: React, TypeScript, Vite, Tailwind CSS, Supabase, Bun
- **Links**: [popsupply.com](https://popsupply.com/)
- **Code**: Client work, closed source

### Classroom Chat Platform
A gamified classroom communication platform enabling teachers, parents, and students to collaborate effectively. Used by 100 users.
- **Tech**: Python, Flask, JavaScript, React, Vite, HTML, CSS, SQLAlchemy
- **Links**: [Live demo](https://blossom.benmega.com/) · [Code](https://github.com/benmega/classroom-chat)

### Mega Chess
Android app for playing asynchronous international and Chinese chess.
- **Tech**: Android, Kotlin, SQLite, Python, Flask, SQLAlchemy
- **Code**: Private repository, available on request

### Auto-Prep
AI lesson prep for teachers. Turns slide decks into question banks, then into worksheets, quizzes, and Kahoot or Blooket games. Serverless on AWS with Claude on Bedrock.
- **Tech**: Python, FastAPI, React, TypeScript, Tailwind CSS, AWS, SQLite
- **Links**: [Live demo](https://prep.benmega.com/)
- **Code**: Private repository, available on request

## Other Projects

### Local Chat
A desktop application for peer-to-peer communication without relying on an internet connection.
- **Tech**: Python, Flask, SQLAlchemy, HTML, CSS, JavaScript, React, Vite
- **Code**: Private repository, available on request

### Fractal Defense
2D tower defense game with Python and Pygame.
- **Tech**: Python, Pygame
- **Code**: [benmega/FractalDefense](https://github.com/benmega/FractalDefense)

## Skills & Technologies

| Area | Tools |
| --- | --- |
| Frontend | HTML, CSS, JavaScript, React, Vite |
| Mobile | Android, Kotlin, SQLite, Firebase |
| Backend | Python, Flask, SQLAlchemy, Nginx, Gunicorn |
| AI/ML | PyTorch, OpenAI, Hugging Face, ComfyUI |
| DevOps | AWS, CI/CD, Linux |

## Contact

- **GitHub**: [github.com/benmega](https://github.com/benmega)
- **LinkedIn**: [linkedin.com/in/benmega](https://www.linkedin.com/in/benmega/)
- **Email**: [ben@benmega.com](mailto:ben@benmega.com)

## About This Repository

The source of the portfolio site. It is a static site in plain HTML, CSS and JavaScript with no build step: open `index.html` in a browser to see it. The page loads its icon fonts and some logos from CDNs (jsDelivr, Wikimedia) and the Fractal Defense screenshots from the GitHub API, so it needs an internet connection to look complete.

`package.json` lists `simple-icons`, but no file in the repository imports it (the page loads those icons from jsDelivr), so there is nothing to install.

### Layout

- `index.html`: the whole page. Hero, project cards, skills, footer, the screenshot lightbox and the "Request Access" dialog that the private-repository buttons open.
- `styles.css`, `script.js`: styling, and the behaviour of the floating Classroom Chat owl, the scroll animations, the screenshot lightbox (swipe and arrow keys move between screenshots) and the pages. The page snaps to the hero, each project and each skills category, on phones and desktops alike, so one swipe, wheel notch or arrow key moves one page. Each section's title bar stays at the top with the page number, and the skills cylinder holds still while each category lights up in turn.
- `assets/`: profile photo, project logos and one screenshot folder per project (for example `assets/mega-chess` and `assets/auto-prep`).
- `scripts/`: the gallery updater and its tests. See [scripts/README.md](scripts/README.md).
- `.githooks/pre-commit`: optional hook that runs the gallery updater before each commit. Setup is in [scripts/README.md](scripts/README.md#run-it-on-every-commit).
- `.github/workflows/deploy.yml`: the deploy workflow.
- `live_index.html`, `live_script.js`, `live_styles.css`: older snapshots of the page, script and stylesheet. Nothing in the repository references `live_script.js` or `live_styles.css`, the gallery updater skips `live_*` pages, and the deploy workflow does not exclude them.

### Screenshot galleries

The Screenshots buttons on the project cards open a lightbox. Each button gets its images in one of three ways:

- `data-gallery-dir="assets/<folder>"` (Mega Chess, Auto-Prep): `scripts/update-galleries.mjs` writes the folder's images into `data-images`. See [scripts/README.md](scripts/README.md).
- `data-repo` and `data-folder` (Fractal Defense): `script.js` asks the GitHub API for the images in that folder of the repository when the button is clicked.
- A hand-written, comma separated `data-images` list.

### Deploy

Pushing to the `prod` branch runs `.github/workflows/deploy.yml`, which:

1. Sets up Node 24 and runs `node scripts/update-galleries.mjs --strict`.
2. Configures AWS credentials from the repository secrets `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, with the region `ap-southeast-1`.
3. Runs `aws s3 sync . s3://benmega.com --delete`, which removes files from the bucket that are no longer in the repository. It leaves out `.git`, `.github`, `.idea`, `.venv`, `scripts`, `.githooks`, `node_modules`, `package.json`, `package-lock.json`, `.gitignore`, `*.gitkeep` and `README.md`.

### Tests

The gallery updater has a self-test. Run it from the repository root:

```
node --test scripts/
```
