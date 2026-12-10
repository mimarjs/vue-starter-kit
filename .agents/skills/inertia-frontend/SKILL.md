---

name: inertia-frontend
description: Builds Vue pages, forms, layouts and components with Inertia, TypeScript and Tailwind CSS 4 in a Mimar application, typed from their handlers. Use when creating or editing files under resources/js/ or resources/css/, rendering pages from handlers, or sharing props.
---

# Inertia frontend (Vue, TypeScript, Tailwind CSS 4)

The guides: `inertia.md` (rendering, props, typed pages, links, forms, flash data, error pages, server-side rendering, testing) and `vite.md` (`npx mimar docs --path`). For client-side Inertia v3 (`@inertiajs/vue3`: `<Form>`, `useForm`, `<Link>`, `router`), the official docs at https://inertiajs.com/docs/v3 apply. Their server-side examples are Laravel PHP: use `inertia.md` for the server.

## Layout

| Path                                             | Holds                                                                                                                           |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `resources/js/app.ts`, `ssr.ts`, `pages.ts`      | The client entry, the server-rendering entry, the page resolver                                                                 |
| `resources/js/pages/<Resource>/<Page>.vue`       | Pages: `inertia.render('Posts/Index')` is `pages/Posts/Index.vue`                                                               |
| `resources/js/layouts/`                          | `AppLayout` (signed-in pages, takes `title`), `AuthLayout`, `SettingsLayout`                                                    |
| `resources/js/components/`                       | `Button` (`variant="danger"`), `TextField` (`label`, `name`, `error`, `default-value`), `TextLink`, `Status`, `Section`, `Logo` |
| `resources/css/app.css`                          | Tailwind CSS 4: `@import "tailwindcss"`, theme in `@theme`; there is no `tailwind.config.js`                                    |
| `app/http/middleware/handle-inertia-requests.ts` | Shared props (`name`, `auth.user`, `flash.status`), the root view, the error page                                               |

Reuse the layouts and components before writing new ones. A type used by one page stays in that page. Components are single-file components with `<script setup lang="ts">`, named in PascalCase.

## Server to page

- A handler renders with `inertia.render('Posts/Show', { post, canEdit })` from `mimarjs/inertia`. Pass only what the page needs. Hidden columns (`password`) never reach the page.
- The page types its props from the handler: `PageProps<typeof show>` from `mimarjs/client`, importing the handler with `import type`. Vue's compiler reads the prop names from the type given to `defineProps`, and it cannot work them out of `PageProps<…>` ("Unresolvable type"), so name the props the page uses, each typed from it: `type Props = PageProps<typeof show>` then `const { post, canEdit } = defineProps<{ post: Props['post']; canEdit: Props['canEdit'] }>()`. vue-tsc checks them against the handler all the same. Never import server code as a value in `resources/js/` (lint refuses it). Models arrive as their columns, timestamps as ISO strings, a paginator as `{ data, currentPage, links, … }`.
- Shared props are on every page: `auth.user` (`null` for guests), `name`, `flash.status`, and `errors`. Take them as props (`auth: Props['auth']`), or `usePage<SharedProps>().props` in a layout.
- A message after a form: the handler returns `redirectRoute(show, { post }).with('status', 'Post saved.')` or `back().with('status', …)`. The page shows it with `<Status v-if="flash.status !== null">{{ flash.status }}</Status>`.
- After POST, PUT, PATCH or DELETE, return a redirect. Validation failures redirect back by themselves, with errors per field.

## Links and forms

- Links come from the generated routes, never from written paths: `import { routes } from 'app/generated/routes'`, then `routes.posts.show({ post: post.id })`, `routes.posts.index()`. The key is the handler file's path in `app/http/handlers`, camelCased, then the export (`settings/profile.ts` gives `routes.settings.profile.edit`). `npm run check` regenerates `.mimar/routes.ts`, and so does `npm run dev`. After adding a route, run `npx mimar types` so new links type-check.
- Use `<Link :href="…">` from `@inertiajs/vue3`, never `<a>`, for pages of this application. A link that changes something: `<Link :href="routes.posts.destroy({ post: post.id })" as="button">`.
- Use `<Form v-slot="{ errors, processing }" :action="routes.posts.store()">` for forms. It sends the right method, CSRF token and fields, and gives `errors` and `processing`. Name each field as the server's input names it.
- `<Form>` reads the fields themselves, so they need no `v-model`. A field's starting value is `TextField`'s `default-value`, or a `<textarea>`'s content. Never bind `:value` to an input in a form: Vue sets it again at each render, over what was typed. On a plain `<input>` use `:value.attr`.

```vue
<script setup lang="ts">
import { Form } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { edit } from 'app/http/handlers/posts'
import Button from 'app/resources/js/components/Button.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import AppLayout from 'app/resources/js/layouts/AppLayout.vue'

type Props = PageProps<typeof edit>
const { post } = defineProps<{ post: Props['post'] }>()
</script>

<template>
    <AppLayout :title="`Edit ${post.title}`">
        <Form v-slot="{ errors, processing }" :action="routes.posts.update({ post: post.id })" class="grid gap-5">
            <TextField label="Title" name="title" :default-value="post.title" required :error="errors.title" />
            <label class="grid gap-1.5 text-sm font-medium">
                Body
                <textarea name="body" required rows="8" class="rounded-md border border-zinc-300 px-3 py-2">{{ post.body }}</textarea>
                <span v-if="errors.body !== undefined" class="text-red-600">{{ errors.body }}</span>
            </label>
            <div>
                <Button :disabled="processing">Save</Button>
            </div>
        </Form>
    </AppLayout>
</template>
```

Fields shared by the Create and Edit pages go in a component (`resources/js/components/PostFields.vue`) that takes the post, or nothing, and `errors: Partial<Record<'title' | 'body', string>>` from `<Form>`. The starter has no textarea or date component: use `<textarea>` as above, and `<TextField type="date" …>` for a date (it sends `2026-06-01`).

A list from a paginator reads `posts.data`. Its page links are in `posts.links`, each with a `url` (or `null`) and a `label`.

## Vue and Tailwind

- Imports of the application's files carry their extension (`app/resources/js/components/Button.vue`). Imports of server files use `import type` and no extension (`app/http/handlers/posts`).
- Tailwind 4 utilities: `bg-blue-500/50` instead of `bg-opacity-*`, `shrink-*` and `grow-*`, `gap-*` between siblings. Match the `dark:` variants the starter uses.
- Server-side rendering must produce the same markup as the browser: take times, random values and locale-dependent text from props, or compute them in `onMounted`.
- If a page does not appear or Vite reports a missing manifest, run `npm run build`, or keep `npm run dev` running.

## Checking

`npm run check` type-checks the server with `tsc` and the pages with `vue-tsc` (two TypeScript configurations: `tsconfig.json` and `resources/js/tsconfig.json`), and lints, templates included. vue-tsc does not run on TypeScript 7 yet, so this application uses TypeScript 6. `npm run build` builds the client and the server-rendering bundle. Tests check pages with `assertInertia` (see the `testing-mimar-apps` skill).
