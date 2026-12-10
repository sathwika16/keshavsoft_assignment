# Mazer Commerce Dashboard

A customized commerce operations dashboard built on the MIT-licensed [Mazer](https://github.com/zuramai/mazer) Bootstrap 5 template. The existing Mazer/Vite/Nunjucks shell is retained, with a new sales overview, responsive order table, and product summary.

## Run locally

```sh
npm install --legacy-peer-deps
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build` and preview it with `npm run preview`.

## Data and behavior

`src/assets/static/data/commerce-dashboard.json` is the dashboard's sample data source. Mazer's Vite copy pipeline publishes it at `assets/static/data/commerce-dashboard.json`. The page loads the fixture with `fetch`; metric cards and the ApexCharts visualizations respond to the reporting-period selector. The order list supports text search and status tabs, and Export orders downloads the fixture rows as CSV. Replace the JSON fetch with an API URL to connect a backend that returns the same shape.

Page-specific layout and interactions live in `src/index.html` and `src/assets/js/pages/commerce-dashboard.js`. Styling is isolated in `src/assets/scss/commerce-dashboard.scss`, which is loaded after Mazer's existing theme. Sidebar destinations reuse Mazer's included pages as working navigation targets.

## Publish a personal fork

This workspace was cloned from the upstream project and does not have a personal GitHub fork remote configured. To deliver the requested fork link, create a fork of `zuramai/mazer` on GitHub, then point this clone at it and push your branch:

```sh
git remote rename origin upstream
git remote add origin https://github.com/<your-account>/mazer.git
git push -u origin main
```

The upstream template is MIT-licensed; see [LICENSE](LICENSE).