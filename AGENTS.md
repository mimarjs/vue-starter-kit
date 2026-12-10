# Mimar application

A [Mimar](https://github.com/mimarjs/framework) application: a TypeScript server on Node.js, with Vue pages through Inertia, Tailwind CSS 4 and server-side rendering.

Mimar follows Laravel's design, but it is new, so **do not guess its API from Laravel PHP, AdonisJS, NestJS or Express.** The guides for the installed version are in `node_modules/mimarjs/docs/` (`npx mimar docs --path` prints the folder, `npx mimar docs <topic>` prints one guide). Read `documentation.md`, the index, then the guide for the feature, before you use an API this application does not already use.

## Where things go

| Thing                    | Place                                                                                | Generator (`npx mimar …`)              |
| ------------------------ | ------------------------------------------------------------------------------------ | -------------------------------------- |
| Routes                   | `routes/web.ts` (pages); `routes/api.ts` (JSON under `/api`, added by `install:api`) |                                        |
| Handlers                 | `app/http/handlers/<resource>.ts`, one exported function per action                  | `make:handler posts --resource`        |
| Validation inputs        | In the handler file; `app/http/inputs/` when several handlers share one              |                                        |
| Models                   | `app/models/<model>.ts`, one per file                                                | `make:model Post --migration --policy` |
| Policies                 | `app/policies/<model>-policy.ts`                                                     | `make:policy Post`                     |
| Migrations               | `database/migrations/`                                                               | `make:migration create_posts_table`    |
| Factories, seeders       | `database/factories/<model>.ts`, `database/seeders/`                                 | `make:factory Post`, `make:seeder`     |
| Middleware               | `app/http/middleware/`                                                               | `make:middleware`                      |
| Multi-step domain work   | `app/actions/<domain>.ts`, plain async functions                                     |                                        |
| Services, startup checks | `app/providers/app-service-provider.ts`                                              |                                        |
| Framework settings       | `.env`; defaults, and what a variable cannot hold, in `config/<section>.ts`          | `config:publish <section>`             |
| Your own settings        | `config/services.ts`, or `config/<name>.ts`, with `defineConfig`                     |                                        |
| Pages                    | `resources/js/pages/<Resource>/<Page>.vue`                                           |                                        |
| Components, layouts      | `resources/js/components/`, `resources/js/layouts/`                                  |                                        |
| Tests                    | `tests/feature/<resource>.test.ts`, setup in `tests/setup.ts`                        | `make:test posts`                      |

## Checking your work

- `npm run check` writes the route types (`.mimar/routes.ts`), type-checks the server and the pages, and lints with Biome. `npx biome check --write .` fixes formatting.
- `npm test` runs every test; `npx mimar test tests/feature/posts.test.ts` or `--filter="drafts"` runs some.
- After adding a migration, run `npx mimar migrate`. Tests migrate their own database.
- `npx mimar config:show database` prints a configuration section's values and the variable each comes from.
- A task is done when `npm run check` and `npm test` both pass.

## Conventions

- Check sibling files first and follow the patterns already here.
- Resources have the seven actions: `index`, `create`, `store`, `show`, `edit`, `update`, `destroy`. An operation that is not one of them is a resource of its own under the record (`published-posts.ts` with `store` and `destroy`, on `/posts/{post}/publication`), not a custom verb.
- Handlers stay thin: validate, authorize, do the work (a model call, or an action function), return a response.
- Every input says who may send it: `.authorize(anyone)`, `.authorize(authenticated)`, or `.authorize(() => can(PostPolicy.create))`. A handler that loads a record calls `authorize(PostPolicy.update, post)` before it validates.
- Services are bound in a provider and read with `resolve(Key)`.
- Validation for the whole application is registered with `app.validation()` in the provider's `register()`: a rule several inputs share, messages in another language, and how strong a new password must be. A field that checks an existing password (sign-in, current password, account deletion) keeps `v.password().required().min(1)`, which the password defaults do not change.
- Never read `process.env`: framework settings come from `.env`, your own from a section in `config/`.
- Never use `Date`: use `now()`, `today()` and `Temporal`, so that tests control the clock.
- Import the application's files as `app/…` without `.ts` (`app/models/post`). Pages and components are imported with their `.vue` (`app/resources/js/components/Logo.vue`). Pages import server code with `import type` only.
- Links come from handlers, never from written paths: `route(posts.show, { post })` or `redirectRoute(…)` on the server; `routes.posts.show({ post: post.id })` from `app/generated/routes` in pages.
- Write few comments: only a non-obvious _why_.

## Skills

Load the skill under `.agents/skills/` for the area you work on:

- `writing-mimar-apps`: finding the guides, where things go, resource handlers, actions, the container, configuration, mail, notifications, files, calls to other services, feature flags.
- `database-and-models`: models, columns, relationships, queries, migrations, factories.
- `validation-and-input`: inputs, rules, authorization of input, query strings, uploads, named rules, messages in another language, password defaults.
- `auth-and-authorization`: sessions, protected routes, policies, API tokens (`install:api`).
- `queues-and-workflows`: jobs and workers, events and listeners, scheduled tasks, durable workflows, the cache and locks.
- `testing-mimar-apps`: feature tests, factories, fakes, the checklist for each endpoint.
- `inertia-frontend`: pages, `PageProps<typeof handler>`, `<Form>`, shared props, links.
