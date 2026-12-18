# Repository structure

OpenFlower is a pnpm monorepo with four deployable applications and one shared package. There is one root lockfile; application-local lockfiles, dependency directories, generated builds and operational evidence do not belong in source control.

## Applications

| Directory | Responsibility | Build output |
| --- | --- | --- |
| `apps/api` | NestJS HTTP, WebSocket collaboration, background queues, persistence and provider integrations | `dist/` |
| `apps/web` | Creation studios, projects, canvas, accounts and checkout | `chat-dist/` |
| `apps/admin` | Users, models, tasks, growth, payments and platform configuration | `admin-dist/` |
| `apps/landing` | Static product introduction, using the shared homepage renderer | `dist/` |

Web and Admin communicate with the API over configured HTTP and WebSocket origins. Landing serves presentation content and links to the application; it is not a second copy of Web.

## API boundaries

- `src/main.ts` starts the process; `src/app.module.ts` composes NestJS modules and global interceptors.
- `src/config` owns environment interpretation and HTTP/runtime security defaults.
- `src/common` contains guards, filters, interceptors and utilities used across API domains.
- `src/modules/<domain>` owns its controller, DTOs, service and entity registration. Provider adapters remain under the creation domain that uses them.
- `src/migrations` preserves historical database upgrade order. Unused frontend routes are not evidence that a database table or migration can be removed.

Use explicit service interfaces for cross-domain work. Do not create a new generic package merely to move a single application's helpers. Further domain separation should be driven by dependency and test evidence, not by renaming active modules in bulk. See [API domains](api-domains.md).

## Shared UI

`packages/ui` has actual consumers and explicit exports:

| Import | Consumers | Purpose |
| --- | --- | --- |
| `@openflower/ui/safe-html` | Web, Admin | Shared DOMPurify policy and Vue directive |
| `@openflower/ui/home` | Web, Landing | Homepage content, rendering and interaction lifecycle |
| `@openflower/ui/home/styles.css` | Web, Landing output | Homepage styles |
| `@openflower/ui/home/assets/*` | Web, Landing output | Shared local imagery |

Imports must use package exports, not paths such as `../../../../../packages/...`. Landing copies the resolved homepage directory into its static output. The unused `api-client`, `shared` and `config` placeholder packages have been removed; there is no implied second HTTP client implementation.

## Tooling and non-code content

- `scripts/` exposes development, verification, maintenance and deployment commands; `scripts/lib/` holds shared implementations.
- `tests/` exercises repository policy and cross-application contracts. API tests stay next to their modules; frontend tests stay in the consuming app.
- `deploy/` contains reusable deployment templates, including a separate local-dependencies Compose file.
- `docs/` is organized by architecture, development, integrations, deployment, maintenance and migration compatibility.
- `design/brand/` stores editable brand source assets. Runtime assets stay with their consuming application or shared UI package.
- `.local/` is ignored and stores local operation records; `build/` contains ignored release packages. Neither is included in Docker build contexts.
