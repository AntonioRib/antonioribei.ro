# antonioribei.ro

[António Ribeiro's personal website](https://antonioribei.ro) is a static Astro
site with a homepage and a [projects archive](https://antonioribei.ro/projects/).

## Local development

Use Node.js 24 (see `.nvmrc`) and npm. No Azure account or environment
variables are needed to run the site.

```sh
nvm use
npm ci
npm run dev
```

Pages live in `src/pages/`, shared UI in `src/components/` and `src/layouts/`,
and site copy and project entries in `src/data/`. The homepage shows the first
three visible projects. `draft: true` hides a project from production builds,
not from readers of the repository. Files in `public/` ship as-is.

Keep interface text in `src/data/ui-copy.ts` and the curated project list in
`src/data/projects.ts`. Link only to public repositories and approved demos.
The Blog link targets a homepage placeholder, not an article archive. Contact
uses LinkedIn rather than a published email address. Check PDFs for personal
details and metadata before adding them.

## Checks and deployment

```sh
npm run check
npm run format:check
npm test
npm run build
npm run preview
```

Pull requests run the checks and build without deploying. After a successful
push build on `main`, a separate GitHub Actions job publishes `dist/` to
Azure Static Web Apps. Keep the Azure-generated workflow filename: the
deployment identity depends on it. Store the deployment token in GitHub
Actions secrets, never in the repository.

[Azure infrastructure](infra/README.md) is managed separately. The site uses
aggregate hosting metrics, not browser analytics.

## License

The [MIT license](LICENSE) applies to the website code, tests, workflows and
infrastructure templates. It does not cover personal copy, project descriptions,
branding, artwork or the thesis PDF. Those remain with their respective rights
holders. Third-party dependencies retain their own licenses.
