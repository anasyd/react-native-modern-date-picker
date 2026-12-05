# Documentation site

Edit `docs/index.md` on `main` to update **Next**. Keep the guide complete before tagging a release. The documentation workflow builds on pushes to `main` and runs hourly to pick up npm approvals.

The workflow reads the public npm registry. It uses the npm `latest` version for the home page and keeps earlier published versions in the dropdown. The checked-in snapshots cover 1.x and 2.0.0. For later releases, it builds the guide and images from `docs/` at the matching `v<version>` Git tag.

To build locally from the repository root, run:

```sh
python3 docs/prepare-versions.py
npm ci --prefix docs
npm run build --prefix docs
```

The script updates `docs/versions.json` and adds any missing snapshots locally. GitHub Actions deploys `docs/build` directly to GitHub Pages.
