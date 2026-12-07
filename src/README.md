# SteelArt frontend architecture

## Target structure

```text
src/
  shared/                 # Design tokens and reusable site components
  services/               # Product, cart, favorites and storage services
  data/                   # Catalog and category data
  pages/
    home/                 # Homepage view, styles and controller
    catalog/              # Product listing view, styles and controller
    product-detail/       # Product detail/configurator view, styles and controller
    cart/                 # Cart view, styles and controller
    account/              # Account and favorites views
    content/              # About, contact and policy pages
    admin/                # Admin panel styles, views and controller
  core/                   # Route resolution and application bootstrap
```

## Isolation rules

1. A page may import shared tokens/components/services, but must not import another page's CSS or controller.
2. Page selectors must be scoped below a page root (for example `.catalog-page` or `.product-detail-page`).
3. Shared header/footer changes belong only in shared components.
4. Product and category data must have one source of truth; admin edits must use the same storage/service contract as the storefront.
5. Every migration is done in a separate commit and checked against the previous route before moving on.

## Current migration status

- Homepage stylesheet copied into `src/pages/home/home.css`; root entry remains compatible during migration.
- Admin stylesheet copied into `src/pages/admin/admin.css`; admin entry remains compatible during migration.
- Shared design tokens and page stylesheet boundaries added.
- Existing `app.js` still owns several storefront routes and is intentionally not deleted yet. Route/controller extraction is the next migration phase; removing it before that would break catalog, configurators, cart and favorites.
- Existing root files remain compatibility entry points until each page has been migrated and tested.
