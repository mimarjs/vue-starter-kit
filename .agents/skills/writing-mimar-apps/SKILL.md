---

name: writing-mimar-apps
description: Builds and changes Mimar application code using the installed framework's guides, resource handlers and the application's own patterns. Use when adding features, routes, handlers, models, migrations, validation, middleware, providers, configuration, mail, notifications, file storage, calls to other services, feature flags or any other server code.
---

# Writing Mimar applications

## 1. Read the installed guides

The `mimarjs` package ships the guides for the exact version this application uses. Mimar is new and follows Laravel's design with its own API, so never guess an API from Laravel PHP, AdonisJS, NestJS or Express. Read the guide before you use a framework API that this application does not already use.

```sh
npx mimar docs --path      # the folder: node_modules/mimarjs/docs/
npx mimar docs routing     # one guide, printed
```

Start with `documentation.md`, the index, or open the guide you need:

| Topic                                      | Guide                                                                      |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| Layout, setup, configuration               | `structure.md`, `lifecycle.md`, `configuration.md`                         |
| The container, providers, packages         | `container.md`, `providers.md`, `packages.md`                              |
| Routing, requests, responses, middleware   | `routing.md`, `requests.md`, `responses.md`, `middleware.md`               |
| Validation, uploads, errors                | `validation.md`, `uploads.md`, `errors.md`                                 |
| Session, CSRF, rate limiting               | `session.md`, `csrf.md`, `rate-limiting.md`                                |
| Models, relationships, queries, pagination | `models.md`, `relationships.md`, `queries.md`, `pagination.md`             |
| Migrations, factories, seeding, raw SQL    | `migrations.md`, `factories.md`, `seeding.md`, `database.md`               |
| Sign-in, policies, passwords, verification | `authentication.md`, `authorization.md`, `passwords.md`, `verification.md` |
| Hashing, encryption, logging               | `hashing.md`, `encryption.md`, `logging.md`                                |
| Inertia pages, Vite, server-rendered views | `inertia.md`, `vite.md`, `views.md`                                        |
| Console commands, generators               | `console.md`                                                               |
| Tests                                      | `testing.md`, `database-testing.md`                                        |
| Mail, notifications                        | `mail.md`, `notifications.md`                                              |
| Files, calls to other services             | `storage.md`, `http-client.md`                                             |
| Feature flags                              | `feature-flags.md`                                                         |
| Jobs, events, scheduled tasks, cache       | `queues.md`, `events.md`, `scheduling.md`, `cache.md`, `redis.md`          |
| Durable workflows                          | `workflows.md`                                                             |
| Broadcasting, the WebSocket server         | `broadcasting.md`, `websockets.md`                                         |
| Health checks, tracing, deployment         | `health.md`, `tracing.md`, `deployment.md`                                 |
| Security, performance, upgrading           | `security.md`, `performance.md`, `upgrade.md`                              |

Jobs, events, scheduled tasks, durable workflows and the cache have their own skill: `queues-and-workflows`. Mail, notifications, files, calls to other services and feature flags are in section 6 below.

**When no guide covers something, Mimar does not have it yet.** Do not invent an API for it: write the code in the application, or tell the user which part of the framework is missing.

## 2. Code style and files

- Read sibling files (nearby handlers, models, pages, tests) before writing, and follow their patterns instead of adding a second way to do the same job.
- Name things with domain nouns and verbs (`publish`, `isPublished`, `PostPolicy`), not `process`, `handleData` or `utils`.
- Put the main functions first and the helpers they call after them, so a file reads top-down. Keep code in its own domain: no `helpers`, `common` or `utils` modules.
- Prefer direct model queries and plain functions to repositories, managers or wrapper classes. Use early returns to keep the main path flat.
- Comments only for a non-obvious _why_. Never narrate what the code does.
- Do not create folders or documentation files the task does not need. Stay inside the skeleton's layout.

| Thing                          | Place                                                                                                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Routes                         | `routes/web.ts` for pages (sessions, CSRF, Inertia); `routes/api.ts` for JSON under `/api` (`npx mimar install:api` adds it) |
| Handlers                       | `app/http/handlers/<resource>.ts`; a sub-folder for a group (`admin/users.ts`)                                               |
| Validation inputs              | In the handler file that uses them; `app/http/inputs/<name>.ts` when several handlers share one                              |
| Middleware                     | `app/http/middleware/`                                                                                                       |
| Models                         | `app/models/<model>.ts`, one per file, found at startup                                                                      |
| Policies                       | `app/policies/<model>-policy.ts`                                                                                             |
| Reusable domain work           | `app/actions/<domain>.ts`: plain async functions                                                                             |
| Services, startup checks       | `app/providers/app-service-provider.ts`                                                                                      |
| Console commands               | `app/console/commands/`, found at startup                                                                                    |
| Mailables                      | `app/mail/<name>.ts`, found at startup                                                                                       |
| Notifications                  | `app/notifications/<name>.ts`, found at startup                                                                              |
| Feature flags                  | `app/features/<name>.ts`, found at startup                                                                                   |
| Jobs, events, workflows        | `app/jobs/`, `app/events/`, `app/listeners/`, `app/workflows/`: see the `queues-and-workflows` skill                         |
| Settings                       | `.env`; `config/<section>.ts` sets a framework section's defaults, a `defineConfig` section of your own holds yours          |
| Migrations, factories, seeders | `database/migrations/`, `database/factories/`, `database/seeders/`                                                           |

## 3. Resource handlers

A handler is an exported function that takes the request and returns a response. One file per resource, with the seven actions:

- `index`: the list
- `create`: the form for a new one
- `store`: validate and create
- `show`: one
- `edit`: the form for an existing one
- `update`: validate and save
- `destroy`: delete

`route.resource('/posts', posts)` in `routes/web.ts` registers whichever of them the file exports, with the parameter `{post}`.

When an operation is not one of the seven, make it a resource of its own rather than adding a verb, routed under the record it acts on. Publishing a post is `app/http/handlers/published-posts.ts` with `store` (publish) and `destroy` (unpublish):

```ts
route.post('/posts/{post}/publication', publishedPosts.store)
route.delete('/posts/{post}/publication', publishedPosts.destroy)
```

Its handlers load the post with `Post.fromRoute(request, 'post')` and authorize with their own ability (`PostPolicy.publish`, see the `auth-and-authorization` skill). Pages link to them by the file's name: `routes.publishedPosts.store({ post: post.id })`. Resending an invitation is `invitation-resends.ts` with `store`, on `/invitations/{invitation}/resend`.

### Thin handlers

A handler reads like a summary of the exchange:

1. Load the record: `Post.fromRoute(request, 'post')` (a 404 when there is none).
2. Authorize: `await authorize(PostPolicy.update, post)`.
3. Validate: `await request.validate(UpdatePost(post))`.
4. Do the work: a model call, or an action function.
5. Respond: `inertia.render(…)` for a page, `redirectRoute(…)` after a change, `json(…)` for an API.

```ts
import { auth, authorize, can } from 'mimarjs/auth'
import type { HttpRequest } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { redirectRoute } from 'mimarjs/routing'
import { input, v } from 'mimarjs/validation'
import { Post } from 'app/models/post'
import { PostPolicy } from 'app/policies/post-policy'

const fields = {
    title: v.string().required().max(255),
    body: v.string().required(),
}
const StorePost = input(fields).authorize(() => can(PostPolicy.create))
const UpdatePost = (post: Post) => input(fields).authorize(() => can(PostPolicy.update, post))

export async function index(_request: HttpRequest) {
    const posts = await Post.query().where('userId', auth.userOrFail().id).latest().paginate(20)
    return inertia.render('Posts/Index', { posts })
}

export async function store(request: HttpRequest) {
    const form = await request.validate(StorePost)
    const post = await Post.create({ ...form, userId: auth.userOrFail().id })
    return redirectRoute(show, { post }).with('status', 'Post created.')
}

export async function show(request: HttpRequest<{ post: string }>) {
    const post = await Post.query().with('user').fromRoute(request, 'post')
    await authorize(PostPolicy.view, post)
    return inertia.render('Posts/Show', { post, canEdit: await can(PostPolicy.update, post) })
}

export async function update(request: HttpRequest<{ post: string }>) {
    const post = await Post.fromRoute(request, 'post')
    await authorize(PostPolicy.update, post)
    await post.update(await request.validate(UpdatePost(post)))
    return redirectRoute(show, { post }).with('status', 'Post saved.')
}
```

`HttpRequest<{ post: string }>` declares the route parameters, and the router checks that the path supplies them. Links come from handlers: `route(show, { post })` gives `/posts/42` and `redirectRoute(show, { post })` redirects there. Routes have no names.

`npx mimar make:handler posts --resource` writes the seven actions and prints the line for `routes/web.ts`. Its stubs return server-rendered HTML (`view(() => html…)`). In this application, pages are Inertia components, so replace those bodies with `inertia.render('Posts/Index', { … })` and write the pages (see the `inertia-frontend` skill).

### Action functions

When work takes several steps, or a handler and a command both need it, write a plain async function in `app/actions/`:

```ts
// app/actions/posts.ts
import { now } from 'mimarjs'
import type { Post } from 'app/models/post'

export async function publish(post: Post): Promise<Post> {
    await post.update({ publishedAt: now() })
    return post
}
```

The handler calls `await publish(post)`. Do not wrap the function in a class.

## 4. The container, providers and settings

- Bind a service in `app/providers/app-service-provider.ts` (`register(app) { app.singleton(Billing, () => new Billing(…)) }`) and read it with `resolve(Billing)` from `mimarjs`. Tests replace it with `app.swap(Billing, fake)`. See `container.md`, `providers.md`.
- The same `register()` sets validation for the whole application with `app.validation()`: rules by name, messages in another language, password defaults. See the `validation-and-input` skill and `validation.md`.
- Settings come from `.env`. Every framework setting has a variable and a default (`configuration.md` lists them). `config/` has a file for each of Laravel's sections (`app.ts`, `database.ts`, `mail.ts`, `queue.ts`, …) that sets each setting from its variable and default, as Laravel's do: `session.driver = env.string('SESSION_DRIVER', 'database')`. Put a value that differs between environments in `.env`; change a default, or add what a variable cannot hold (a second database connection, another mailer), in the file. A setting a file leaves out keeps the framework's value. `npx mimar config:publish <section>` writes the file of a section the application does not have yet (`hash`, `redis`, `server`, …), and `npx mimar config:show <section>` prints the values in use.
- Your own settings are a section of your own: `export const services = defineConfig((env) => ({ stripe: { key: env.required('STRIPE_KEY') } }))` in `config/services.ts`, read with `config(services).stripe.key`. Never read `process.env` in application code. Add new variables to `.env.example`.
- `bootstrap/app.ts` wires the application: users (`withAuth`), route files (`withRouting`), middleware (`withMiddleware`) and providers (`withProviders`).
- A package is installed with `npm install`, then its provider is listed in `withProviders` before `AppServiceProvider`, which stays last so the application's bindings and commands win. Its settings are changed through its environment variables or its options (`billing({ … })`), never by editing `node_modules`. If it has pages, its install command (`npx mimar billing:install`) copies them into `resources/js/pages/`. See `packages.md`.

## 5. Idioms

- Time: `now()` and `today()` from `mimarjs`, values are `Temporal` (`Temporal.Instant` for timestamps). Never use `Date`: tests freeze and move the clock. Durations are strings: `'5 minutes'`, `'1 hour'`.
- Imports of your own files: `app/models/post`, `app/http/handlers/posts`, `app/config/services`, without `.ts`. Framework imports by subpath: `mimarjs/http`, `mimarjs/model`, `mimarjs/auth`.
- Errors that become responses: `abort(404)` and `abortUnless(condition, 403)` from `mimarjs`, `ModelNotFoundError` (from `findOrFail` and `fromRoute`), `ValidationError.withMessages({ field: 'message' })`, and the policy's `deny()` and `denyAsNotFound()`. See `errors.md`.
- Raw SQL only through the `sql` tag from `mimarjs/db` (`database.md`), which binds every value. Never put user input into SQL text, and allow-list user-chosen sort columns.
- `npx mimar route:list` shows the routes; `npx mimar model:show Post` shows a model and its table; `npx mimar list` shows every command.

## 6. Mail, notifications, files, other services and feature flags

Read the guide before the first use of each: `mail.md`, `notifications.md`, `storage.md`, `http-client.md`, `feature-flags.md`.

### Mail

`npx mimar make:mail welcome` writes `app/mail/welcome.ts`. A mailable has a subject and an `html` view of its data:

```ts
import { defineMail, mailLayout } from 'mimarjs/mail'
import { html } from 'mimarjs/view'

export const WelcomeMail = defineMail({
    name: 'users.welcome',
    subject: 'Welcome',
    view: (data: { name: string }) => mailLayout(html`<p>Welcome, ${data.name}.</p>`),
})
```

- `await mail.to(user).send(WelcomeMail.with({ name: user.name }))` (`mail` from `mimarjs/mail`). `.with()` takes exactly the data the view declares. `mail.to()` takes an address, `{ address, name }` or a `User`.
- `queue(…)` and `later('1 hour', …)` send from a queue worker, so the request does not wait for the mail server. Their data is plain data: pass ids, not models. Give a queued mailable a `name`, so queued copies find it after the file moves.
- `MAIL_MAILER` picks the mailer: `log` while developing (messages are written to the log), `smtp` (run `npm install nodemailer` first), `resend`, `ses` or `failover`. Their variables are in `.env.example`, and the application does not start when the chosen mailer lacks one.
- Tests: `const sent = mail.fake()`, then `sent.assertSent(WelcomeMail, (message) => message.hasTo(user))`, or `assertQueued` for queued mail.

### Notifications

A notification goes to a user through several channels at once: a mail, and a row the application lists. `npx mimar make:notification invoice-paid` writes `app/notifications/invoice-paid.ts`:

```ts
import { defineNotification } from 'mimarjs/notification'
import { InvoicePaidMail } from 'app/mail/invoice-paid'
import type { User } from 'app/models/user'

export const InvoicePaid = defineNotification({
    name: 'invoices.paid',
    via: (user: User) => (user.hasVerifiedEmail() ? ['mail', 'database'] : ['database']),
    mail: (user, data: { invoiceId: number }) => InvoicePaidMail.with({ name: user.name, invoiceId: data.invoiceId }),
    database: (_user, data) => ({ invoiceId: data.invoiceId }),
})
```

- `await notify(user, InvoicePaid.with({ invoiceId: invoice.id }))` (`notify` from `mimarjs/notification`) takes one user or a list. `notify.route({ mail: 'billing@example.com' }, …)` sends to an address that is not a user. `queue: true` with `tries` delivers on a worker.
- The `database` channel stores rows in the `notifications` table, which the starter's migration makes. `notifications.for(auth.userOrFail())` reads the user's own: `.unread()`, `.latest().paginate(20)`, `.unreadCount()`, `.markAsRead(id)`.
- Tests: `const sent = notify.fake()`, then `sent.assertSentTo(user, InvoicePaid, (data, channels) => channels.includes('mail'))`.

### Files

Files live on disks: `local` (`storage/app/private`, the default, never served), `public` (`storage/app/public`, served at `/storage/…`) and `s3` (the `AWS_*` variables). `FILESYSTEM_DISK` picks the default. An upload stores itself under a new random name, and the path goes in the database (here a nullable `avatar_path` column of `users`):

```ts
import { auth } from 'mimarjs/auth'
import { back, type HttpRequest } from 'mimarjs/http'
import { storage } from 'mimarjs/storage'
import { authenticated, input, v } from 'mimarjs/validation'

const UpdateAvatar = input({ avatar: v.file().required().image().maxSize('2mb') }).authorize(authenticated)

export async function update(request: HttpRequest) {
    const user = auth.userOrFail()
    const { avatar } = await request.validate(UpdateAvatar)
    const path = await avatar.store('avatars', { disk: 'public' })
    if (user.avatarPath !== null) await storage.disk('public').delete(user.avatarPath)
    await user.update({ avatarPath: path })
    return back().with('status', 'Your avatar has been saved.')
}
```

- Keep the path, never the URL: `storage.disk('public').url(path)` gives the URL. Never build a name from `file.name`, which the visitor chose.
- `storage.put(path, contents)`, `get(path)` (bytes, or `null`), `text`, `exists`, `delete`. A private file goes out through a handler that authorizes first and returns `storage.download(path, 'invoice.pdf')`.
- Tests: `const disk = storage.fake('public')`, post `{ multipart: { avatar: fakeFile.image('me.png', 200, 200) } }` (`fakeFile` from `mimarjs/testing`), then `disk.assertExists(path)`.

### Calling other services

```ts
import { http } from 'mimarjs/http-client'

interface Rates {
    base: string
    rates: Record<string, number>
}

export async function latestRates(): Promise<Rates> {
    const response = await http.retry(3, ['200ms', '1s']).get('https://rates.example.com/latest', { query: { base: 'EUR' }, timeout: '5s' })
    return response.throw().json<Rates>()
}
```

- Give every request a `timeout`, and `retry(times, waits)` for a service that fails for a moment. `throw()` turns a 4xx or 5xx into an `HttpClientError`.
- An API used from several places gets a class in `app/` with a client made once, `http.baseUrl(url).withToken(token).timeout('10s')`, bound in the provider with its key from `config/services.ts`.
- A URL a user gives you (a webhook endpoint, an image to fetch, a link to preview) goes through `http.safe()`, which refuses private and internal addresses.
- Tests: `tests/setup.ts` sets `preventStrayRequests: true`, so a request that no fake answers fails the test. Fake each service in the test: `const rates = http.fake({ 'rates.example.com/*': http.response({ base: 'EUR', rates: { USD: 1.1 } }) })`, then `rates.assertSentCount(1)`. An SDK that calls `fetch` itself is not faked: bind it in the provider and replace it with `app.swap()`.

### Feature flags

`npx mimar make:feature new-dashboard` writes `app/features/new-dashboard.ts`. The function decides the value for one user the first time the user is checked, and the value is stored in the `features` table, which the starter's migration makes:

```ts
import { defineFeature, lottery } from 'mimarjs/feature'
import type { User } from 'app/models/user'

export const newDashboard = defineFeature('new-dashboard', (user: User) => user.email.endsWith('@example.com') || lottery(1, 10))
```

- `await feature.active(newDashboard)` (`feature` from `mimarjs/feature`) checks the signed-in user, and `feature.for(user).activate(newDashboard)` changes one user's value. `--global` makes one switch for the whole application.
- `requireFeature(newDashboard)` guards a route, after `authenticate()`. Pages get values shared from `HandleInertiaRequests`: `features: await feature.values([newDashboard])`.
- Keep the name when you move the file: values are stored under it. `npx mimar feature:purge new-dashboard` forgets them.
- Tests: `feature.fake({ 'new-dashboard': true })`.

### Pages that update live

`npx mimar reverb:install` sets up the WebSocket server and Echo. Events then broadcast to the browser (`defineEvent(name, { broadcast })`), and a prop made with `inertia.live()` reloads on the page when its event arrives. Read `broadcasting.md` and `websockets.md` first.
