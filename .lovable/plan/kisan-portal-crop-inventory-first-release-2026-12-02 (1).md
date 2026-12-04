# Kisan Portal — Crop Inventory First Release

## Scope
Build the first usable Kisan Portal screen around crop inventory and dynamic custom fields. The supplied Python/Flask/Jinja stack is adapted to this project's fixed TanStack Start and React stack. Other modules in the specification (market sales, weather, advisory, AI copilot) remain out of this first release.

## What will be built
- A government-service-style portal shell with accessibility controls, farmer/location identity, and a clear My Crops inventory view.
- Crop records with the specification's core fields: crop, variety, season, dates, quantity, grade, storage status, and expected price.
- Add/edit/detail/delete workflows; dynamic custom key/value fields are saved with each crop and shown on its detail view.
- Responsive inventory summary and table, with a small realistic sample dataset for the first visit.
- Persistent storage in Lovable Cloud; account/profile setup will follow the profile-data answer already requested, without inventing personal details.
- Route-specific page metadata, semantic accessible controls, and focused tests for crop calculations/field handling where applicable.

## Technical approach
Use TanStack Start's existing route and design-token system. Enable Lovable Cloud for persistence; use its generated client and approved user-scoped access patterns. Keep all work within the requested inventory slice and avoid Flask/Python files, since this project runs on the supported React stack.
