# ERPExtra Website Frontend

The frontend is a Vue 3 single-page application built with Vite and served by
the ERPExtra Frappe app. Most marketing pages are assembled from Page Builder
blocks configured in Frappe; their route names are fixed in the frontend, but
the blocks and their content are not hard-coded to a particular route.

## Pages and routes

| URL | Page / feature | Frontend implementation |
| --- | --- | --- |
| `/` | Home page; loads the Frappe Web Page with route `erpextra` | `src/pages/CmsPage.vue` |
| `/platform` | Platform overview | `src/pages/CmsPage.vue` |
| `/industries` | Industries overview | `src/pages/CmsPage.vue` |
| `/industries/:id` | Industry details and its available modules | `src/pages/IndustryDetails.vue` |
| `/modules` | Modules overview | `src/pages/CmsPage.vue` |
| `/how-we-work` | Implementation process | `src/pages/CmsPage.vue` |
| `/clients` | Client stories and directory | `src/pages/CmsPage.vue` |
| `/partners` | Partner information and network | `src/pages/CmsPage.vue` |
| `/resources` | Tutorials and downloads | `src/pages/CmsPage.vue` |
| `/request-a-demo` | Demo request page | `src/pages/CmsPage.vue` |
| `/privacy-policy` | Privacy policy | `src/pages/CmsPage.vue` |
| `/:pathMatch(.*)*` | Other CMS pages: resolves the URL path as a Frappe Web Page route | `src/pages/CmsPage.vue` |

The named CMS routes above request a Web Page with the same route slug (the
home page uses `erpextra`). The fallback route also supports CMS Web Pages with
other slugs. The actual blocks displayed on each CMS page are managed in
Frappe.

## Feature and component map

Every CMS section below is registered in `src/components/sections/index.js`.
Frappe Page Builder chooses which sections appear on a page and supplies their
content. The table lists the Page Builder block name and the Vue component
that renders it.

| Feature / Page Builder block | Vue component |
| --- | --- |
| Hero banner | `src/components/sections/Banner.vue` |
| Top section / hero | `src/components/sections/TopSection.vue` |
| Company statistics | `src/components/sections/Stats.vue` |
| Why ERPExtra | `src/components/sections/WhyERPExtra.vue` |
| Platform cards | `src/components/sections/PlatformCards.vue` |
| ERP configurator and tailored demo request | `src/components/sections/BuildYourERP.vue` |
| Industries overview | `src/components/sections/Industries.vue` |
| Industry content section | `src/components/sections/IndustrySection.vue` |
| Features overview | `src/components/sections/Features.vue` |
| Modules cards | `src/components/sections/ModulesCardsSection.vue` |
| How we work / implementation steps | `src/components/sections/HowWeWork.vue` |
| How-we-work cards | `src/components/sections/HowWeWorkCards.vue` |
| End-to-end process | `src/components/sections/EndToEndProcess.vue` |
| Client trust | `src/components/sections/ClientTrust.vue` |
| Client message / testimonial | `src/components/sections/ClientMessage.vue` |
| Success stories | `src/components/sections/SuccessStories.vue` |
| Client directory | `src/components/sections/ClientDirectory.vue` |
| Global reach | `src/components/sections/GlobarReach.vue` |
| Partnership tiers | `src/components/sections/PartnershipTiers.vue` |
| Partner list | `src/components/sections/PartnersList.vue` |
| Why partner with us | `src/components/sections/WhyPartnerWithUs.vue` |
| Join the network | `src/components/sections/JoinTheNetwork.vue` |
| Resources | `src/components/sections/ResourceSection.vue` |
| Video tutorials | `src/components/sections/VideoTutorials.vue` |
| Downloads | `src/components/sections/Downloads.vue` |
| Contact / get in touch | `src/components/sections/GetInTouch.vue` |
| Live demo | `src/components/sections/LiveDemo.vue` |
| Common questions / FAQ | `src/components/sections/CommonQuestions.vue` |
| Privacy policy content | `src/components/sections/PrivacyPolicy.vue` |
| Closing call to action | `src/components/sections/EndSection.vue` |

### Shared website features

| Feature | Location |
| --- | --- |
| Site-wide navigation and menu links | `src/components/navbar/ErpextraNavbar.vue` |
| Site-wide footer, contact details, and legal links | `src/components/footer/ErpextraFooter.vue` |
| Shared page layout and website-shell loading | `src/layouts/WebsiteLayout.vue` |
| CMS block rendering | `src/components/PageBlocks.vue` |
| Route definitions | `src/router/index.js` |
| Frappe API requests for pages, site shell, and industry details | `src/api/frappe.js` |
| Theme behavior | `src/composables/useTheme.js` |
| Motion and animation behavior | `src/composables/useMotion.js` |
| Animated counters on CMS content | `src/composables/useCounters.js` |

## How CMS pages are rendered

1. `src/router/index.js` selects `CmsPage.vue` for CMS routes and
   `IndustryDetails.vue` for `/industries/:id`.
2. `CmsPage.vue` requests a Frappe Web Page by its route using
   `getWebPage()` from `src/api/frappe.js`.
3. `PageBlocks.vue` maps each block's `web_template` to a component registered
   in `src/components/sections/index.js`.
4. `WebsiteLayout.vue` wraps every route with the shared navigation and footer,
   and loads their configuration from Frappe.

If a section is not appearing on a page, check the Web Page's configured
Page Builder blocks in Frappe and confirm its `web_template` matches a
registered block name in `src/components/sections/index.js`.

## Development

Run these commands from the `frontend/` directory:

```sh
npm install
npm run dev
```

Build the frontend with `npm run build`. Use `npm run build:frappe` to build
the assets for the Frappe app. `npm run preview` serves a local production
build for review.
