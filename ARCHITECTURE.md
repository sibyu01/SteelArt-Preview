# SteelArt Frontend Architecture Standard

This file is the binding frontend standard for every future change in this repository. Read it before editing any page. A change is not complete until the checks in "Required validation" pass.

## 1. Design system
- Shared visual tokens live in `src/shared/tokens.css`. Colors, spacing, content width, radii, shadows and typography decisions must use tokens instead of introducing near-duplicate values.
- The reference visual language is warm ivory, restrained antique gold, dark charcoal, editorial serif headings and clean sans-serif interface text.
- Use one centered content grid and consistent page gutters. Do not independently widen/narrow adjacent sections without a documented full-bleed reason.
- Header, navigation, footer, announcement strip, buttons, cards, icon sizing and focus states are shared components. A page must not recreate or restyle these independently.
- Icons use one consistent stroke family, stroke width, optical size and baseline. Do not mix emoji, random Unicode glyphs and SVG icon styles for interface controls.
- Product photography must preserve its aspect ratio and use intentional `object-fit`/positioning. Avoid white gradients or overlays that wash out product details.

## 2. Page ownership
Every route owns its markup, page stylesheet and page controller. The target structure is:

```text
src/
  shared/       shared shell, tokens, reusable components
  services/     cart, favorites, persistence, product services
  data/         canonical product/category data
  core/         route resolver and application bootstrap
  pages/
    home/       home.html, home.css, home.js
    catalog/    catalog.html, catalog.css, catalog.js
    product-detail/ product-detail.html, product-detail.css, product-detail.js
    cart/       cart.html, cart.css, cart.js
    account/    account.html, account.css, account.js
    content/    content.html, content.css, content.js
    admin/      admin.html, admin.css, admin.js
```

### Import and CSS isolation rules
1. A page controller may import shared services/components and its own page modules only. It must not import another page controller or stylesheet.
2. Page CSS must be scoped beneath its root class: `.home-page`, `.catalog-page`, `.product-detail-page`, `.cart-page`, `.account-page`, `.content-page`, or `.admin-page`.
3. No page stylesheet may style bare `body`, `header`, `footer`, `button`, `a`, `input`, `img`, `main`, or broad shared selectors. Shared styles belong in `src/shared/`.
4. Shared components have one source of truth. Fixing the shared header is allowed to affect all pages; page-only styling is not.
5. Product data has one canonical source in `src/data/`. Admin and storefront must use the same product schema and persistence adapter.
6. No duplicate legacy copy of the same controller/data is to be edited independently. Compatibility files may remain only while migration is in progress and must be marked as such.

## 3. Product customization contracts
- Eye bracelet: image upload and engraving preview only.
- Photo pendant: image upload, pendant shape/size and metal color.
- Personalized tesbih: tesbih name and one/two tassel letters, plus only the product's actual material/size choices.
- Name necklace: name text, chain/metal choices and its own preview.
- A product must never display another product type's fields.
- New options must be represented in product data/schema, not hard-coded into unrelated page templates.

## 4. Change protocol
1. Read this standard and inspect the target page, its imports, shared dependencies and tests.
2. Make the smallest isolated change possible.
3. Do not change shared tokens/components to solve a page-local problem.
4. Run `npm test` and `npm run check`.
5. Test the affected route at desktop (1440px) and mobile (390px); check adjacent routes and admin after any shared change.
6. Verify all navigation, search, favorites, cart, product option, upload and admin controls affected by the change.
7. Record the changed routes and test results in the pull request. Never call a visual/browser test passed unless it was actually run.
8. Keep the change in a branch and merge only after checks pass.

## 5. Required validation
- JavaScript syntax checks for every active script.
- Local asset and stylesheet/script references resolve.
- Required page roots and page entry files exist.
- Page CSS isolation rules are enforced as page modules are migrated.
- Desktop/mobile visual regression checks and critical interaction smoke tests are required before production release.

## 6. Current migration status (2026-12-09)
The repository is still a static preview and the migration branch is intentionally not deployed to production. The homepage category ribbon image treatment was adjusted to restore product contrast and reduce the washed-out appearance. The catalog route now renders a reference-led banner, breadcrumb, category sidebar with counts, price-range form, sorting control and responsive product grid; its stylesheet is isolated under `src/pages/catalog/catalog.css`. Storefront routes continue to share the same header, navigation, account/favorites/cart tools and footer from the common HTML shell. The Pages workflow YAML was corrected so its setup-node and path filters are valid YAML. The home and admin stylesheets are linked from page-owned locations. Product/category definitions are now exported from `src/data/products.js`; cart persistence and header-count logic are exported from `src/services/cart.js`. The storefront entry script is loaded as an ES module and imports these shared modules. Empty placeholder stylesheets for pages that have not yet been migrated were removed to avoid implying that those pages are already implemented. The legacy root `app.js` still owns catalog, product detail, cart, favorites and content-page rendering, while root `site.css` still contains mixed storefront/shared styles. Admin remains on its own legacy controller. Do not describe the architecture as fully migrated until each route has its own real HTML/CSS/controller, favorites and product services are extracted, shared shell/styles are separated, legacy files are retired, and browser tests pass.
