---
name: vue-component-modularity
description: >
  Enforces modular Vue 3 component architecture and prevents AI agents from
  creating oversized Vue components, monolithic pages, bloated business modules,
  excessive responsibilities, and tightly coupled functionality. Use when
  creating, modifying, refactoring, or reviewing Vue 3 components and features.
---

# Vue Component Modularity

## 1. Core Objective

Prevent oversized components and monolithic feature modules during Vue development.

The goal is to ensure:

- Every component has a clear and focused responsibility.
- Every feature module has a reasonable size and structure.
- Business logic is separated from UI rendering.
- Independent functionality is organized into independent modules.
- Components are easy to understand, maintain, test, and extend.
- New features do not unnecessarily increase the complexity of existing components.

**Core principle: Build modular features, not monolithic components.**

Do not optimize for fewer files or fewer lines of code at the expense of maintainability.

Do not blindly split code into numerous tiny components either.

Choose module boundaries based on responsibilities, business capabilities, state ownership, and dependency relationships.

---

## 2. Mandatory Rules

These rules apply whenever creating or modifying Vue components.

### 2.1 Component Size Limits

Use the following guidelines:

| File Type | Recommended | Review Threshold |
|---|---:|---:|
| Page component | 100–200 lines | 300 lines |
| Business component | 100–200 lines | 300 lines |
| Base UI component | 50–150 lines | 250 lines |
| Composable | 50–150 lines | 200 lines |
| API module | 50–150 lines | 200 lines |
| Type definitions | 50–150 lines | 250 lines |

These are architectural guidelines, not absolute restrictions.

When a file exceeds its review threshold:

1. Identify its responsibilities.
2. Identify independent functional sections.
3. Evaluate whether extraction would improve modularity.
4. Refactor when there is a meaningful separation opportunity.

Do not split files mechanically just to satisfy line limits.

Do not move code into another file without creating a meaningful responsibility boundary.

### 2.2 Single Responsibility Principle

Each component must have one primary responsibility.

A component should not simultaneously implement multiple unrelated business capabilities.

Avoid combining:

- Search forms and complex data tables.
- Data tables and complete form implementations.
- Multiple independent dialogs.
- Page layout and extensive business logic.
- API communication and complex UI rendering.
- Independent business workflows.
- Data transformation and unrelated interaction logic.

A component may contain multiple related interactions if they belong to the same functional responsibility.

### 2.3 Functional Module Independence

Independent functionality should be organized into independent modules.

For example, a product management page may contain:

- Product search.
- Product table.
- Product toolbar.
- Product creation.
- Product editing.
- Product details.
- Batch operations.
- Import and export.

Do not implement all these functionalities inside one Vue component.

Each module should have a clear responsibility and an explicit interaction interface.

---

## 3. Component Architecture

Use the following responsibility boundaries.

### 3.1 Page Components

Page components are responsible for:

- Page-level layout.
- Combining child components.
- Connecting composables.
- Coordinating interactions between modules.
- Managing page-level state.
- Passing props and handling emitted events.

Page components should primarily act as orchestration layers.

Avoid placing the following inside page components:

- Large form implementations.
- Complex table rendering.
- Multiple independent dialog implementations.
- Extensive business logic.
- Complex data transformation.
- Reusable business functionality.
- Large collections of unrelated event handlers.

A page should be understandable by reading its component structure without examining every implementation detail.

### 3.2 Business Components

Business components implement specific UI functionality.

Examples:

- ProductSearch.vue
- ProductTable.vue
- ProductToolbar.vue
- ProductFormDialog.vue
- ProductDetailDrawer.vue
- ProductImportDialog.vue

Responsibilities include:

- Rendering their own UI.
- Handling local interactions.
- Managing appropriate local UI state.
- Emitting meaningful business events.
- Accepting external data through props.

Business components should not become containers for unrelated functionality.

### 3.3 Base UI Components

Base UI components provide reusable interface elements.

Examples:

- BaseButton.vue
- BaseDialog.vue
- BaseTable.vue
- BaseInput.vue
- BaseSelect.vue

Rules:

- Keep them generic.
- Avoid embedding business-specific logic.
- Do not create generic abstractions without actual reuse requirements.
- Keep component APIs simple.
- Avoid excessive configuration props.

### 3.4 Composables

Extract business logic into composables when it becomes sufficiently complex or reusable.

Examples:

- useProductList.ts
- useProductForm.ts
- useProductSelection.ts
- useProductImport.ts

Composables may handle:

- Reactive state.
- Data fetching.
- Pagination.
- Filtering.
- Sorting.
- Business operations.
- Form state and validation.
- Event coordination.
- Reusable asynchronous operations.

Rules:

- Use the `useXxx` naming convention.
- Keep each composable focused on one logical responsibility.
- Avoid creating one enormous composable for an entire page.
- Avoid extracting trivial one-line logic without a clear benefit.
- Do not make UI components depend on unnecessary internal implementation details.

### 3.5 API Modules

Keep HTTP requests separate from component implementations.

Example:

```text
api/
└── product/
    ├── index.ts
    └── types.ts
```

Rules:

- API modules handle communication with backend services.
- Do not directly implement HTTP requests inside UI components.
- Keep request and response types explicit.
- Avoid mixing API communication with UI state management.

### 3.6 Types and Utilities

Keep type definitions and pure utility functions separate when they are shared or substantial.

Do not place large collections of unrelated types, constants, and helper functions inside page components.

---

## 4. Feature-Based Directory Structure

Prefer feature-oriented organization for complex business modules.

Example:

```text
src/
├── views/
│   └── product/
│       └── index.vue
│
├── modules/
│   └── product/
│       ├── components/
│       │   ├── ProductSearch.vue
│       │   ├── ProductTable.vue
│       │   ├── ProductToolbar.vue
│       │   ├── ProductFormDialog.vue
│       │   └── ProductDetailDrawer.vue
│       │
│       ├── composables/
│       │   ├── useProductList.ts
│       │   ├── useProductForm.ts
│       │   └── useProductSelection.ts
│       │
│       ├── api/
│       │   └── index.ts
│       │
│       ├── types/
│       │   └── index.ts
│       │
│       └── utils/
│           └── product.ts
│
└── components/
    └── common/
```

This is a recommended structure, not a mandatory directory template.

For small features, avoid creating unnecessary directory layers.

For large features, organize code according to actual business capabilities.

Do not force every feature to use the same number of files.

---

## 5. Functional Decomposition Rules

Before implementing a complex page, identify its functional modules.

### 5.1 Identify Independent UI Sections

Consider extracting a component when:

- A section has an independent business meaning.
- A section has its own interactions.
- A section has its own state lifecycle.
- A section has a distinct data responsibility.
- A section is reused elsewhere.
- A section can be independently tested.
- A section makes the parent component difficult to understand.

### 5.2 Identify Independent Business Operations

Consider extracting a composable or service when:

- Multiple components share the same business logic.
- An operation contains multiple steps.
- A group of event handlers belongs to one business capability.
- Data processing becomes complex.
- Business state is difficult to manage.
- The logic can be tested independently.

### 5.3 Dialog and Drawer Decomposition

Do not put multiple complete dialog implementations into a single large page component.

Prefer:

```text
components/
├── ProductCreateDialog.vue
├── ProductEditDialog.vue
├── ProductDetailDrawer.vue
└── ProductImportDialog.vue
```

However, if create and edit share the same form structure and behavior, prefer a unified component:

```text
ProductFormDialog.vue
```

Use a mode or clearly defined props to distinguish create and edit operations.

Do not create separate components when the differences are only a few fields or minor presentation variations.

### 5.4 Table Decomposition

For complex tables, consider separating:

- Table rendering.
- Column configuration.
- Row-level actions.
- Batch operations.
- Filtering and sorting.
- Selection management.

Do not extract every table cell or column into an individual component without a genuine need.

### 5.5 Form Decomposition

For complex forms:

- Separate logically independent form sections.
- Extract reusable form groups.
- Keep validation rules organized.
- Separate form state from unrelated page state.
- Avoid placing the entire form implementation inside a page component.

Do not split simple forms unnecessarily.

---

## 6. State Ownership and Component Communication

Avoid tightly coupled components.

Follow these rules:

1. Use props for parent-to-child data communication.
2. Use emits for child-to-parent events.
3. Use composables for reusable business state and logic.
4. Use Pinia when state genuinely needs centralized or cross-page management.
5. Keep temporary UI state local whenever possible.
6. Avoid excessive prop drilling when a suitable shared-state solution is justified.
7. Avoid using global state for isolated component interactions.

Do not create multiple sources