# SHRED QUEST — Body-Fat Timeline

A single-page pixel-art calculator for weight loss and body-fat timelines. It is built with React, TypeScript, Vite and Tailwind CSS.

## Live site

- **App:** https://kyrollll.github.io/CAL/
- **Repository:** https://github.com/KYROllll/CAL
- **Root domain:** https://kyrollll.github.io/ belongs to the `KYROllll.github.io` user repository, if that repository exists. This app is a project site under `/CAL/` and does not control the root domain.

The live site is deployed from the `main` branch by the GitHub Actions workflow in `.github/workflows/deploy.yml`. The workflow builds the Vite bundle and publishes `dist/`. In the repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.

## Local development

```bash
npm install
npm run dev      # start the dev server
npm run build    # type-check and build to dist/
npm run preview  # preview the production build
npm run lint     # run oxlint
```

The Vite config uses `base: './'`, so assets load from relative paths. The build works on the `/CAL/` subpath and from any static host.
