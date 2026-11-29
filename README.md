### Erpextra Website

ERPExtra marketing site: Vue 3 SPA with Frappe Web Page / Page Builder as CMS.

### Installation

```bash
cd $PATH_TO_YOUR_BENCH
bench get-app $URL_OF_THIS_REPO --branch version-16
bench install-app erpextra_website
```

### Frontend (Vue SPA)

```bash
cd apps/erpextra_website/frontend
npm install
npm run build          # outputs to erpextra_website/public/frontend
bench --site <site> clear-cache
```

Dev server (proxies `/api` to Frappe):

```bash
cd apps/erpextra_website/frontend
FRAPPE_URL=http://127.0.0.1:8001 npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:8080/`). The Vite
development server uses `/` as its base path; production builds continue to use
`/assets/erpextra_website/frontend/`.

Editors continue to manage content in Desk via **Web Page** Page Builder blocks. The SPA loads pages through:

- `erpextra_website.erpextra_website.website_api.get_website_shell`
- `erpextra_website.erpextra_website.website_api.get_web_page`
- `erpextra_website.erpextra_website.website_api.get_industry_details`

### Contributing

This app uses `pre-commit` for code formatting and linting. Please [install pre-commit](https://pre-commit.com/#installation) and enable it for this repository:

```bash
cd apps/erpextra_website
pre-commit install
```

### License

mit
