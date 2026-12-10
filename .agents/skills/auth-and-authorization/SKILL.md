---

name: auth-and-authorization
description: Works with signing in, protected routes, email verification, policies and permission checks in a Mimar application, and adds API tokens with install:api. Use when working on login, registration, logout, password resets, protected routes, policies, who may do what, or token authentication for an API.
---

# Authentication and authorization

The guides: `authentication.md`, `authorization.md`, `passwords.md`, `verification.md`, `hashing.md` and `rate-limiting.md` (`npx mimar docs --path`).

## What this application already has

- `bootstrap/app.ts` signs users in with a session (`auth.session(User)`) and names the auth pages (`auth.pages({ login, home, verificationNotice })`), which is where `authenticate()`, `guest()` and `verified()` send people.
- Registration, sign-in and sign-out, password reset and email verification are in `app/http/handlers/auth/`, with their pages in `resources/js/pages/Auth/` and tests in `tests/feature/auth/`. Profile, password and account deletion are in `app/http/handlers/settings/`. Change these files rather than writing a second flow.
- `routes/web.ts` has three groups: `guest()` for signing up and in; `authenticate()` for any signed-in user (settings, verification); and inside it `verified()` for the rest of the application. Put new pages for signed-in users in the `verified()` group unless an unverified user must reach them.
<!-- @two-factor -->
- Two-factor authentication: `app/actions/sign-in.ts` sends a user who turned it on to `/two-factor-challenge` before `auth.login()`, and the challenge accepts a code from their authenticator app (`twoFactor.verify()`) or a recovery code (`twoFactor.redeemRecoveryCode()`). The settings page in `app/http/handlers/settings/two-factor.ts` is behind `confirmPassword()` from `mimarjs/auth`, which asks for the password again once `auth.passwordTimeout` has passed; put it on any other route that needs the password again. `npx mimar install:api` sees the two-factor columns in `app/models/user.ts` and writes a `POST /api/tokens` that also asks these users for a `code` from their authenticator app or a `recoveryCode`; `authentication.md` explains it under "Tokens and two-factor authentication".
<!-- @end -->
<!-- @teams -->
- Teams: each user gets a personal team when they sign up (`app/actions/create-user.ts`) and works in one team at a time (`currentTeam(user)` in `app/actions/teams.ts`, kept in `users.current_team_id`). A member's role, `owner`, `admin` or `member`, is on `memberships`, and `TeamPolicy` (`app/policies/team-policy.ts`) says who may rename a team, invite, change roles, remove members and delete it. Give a team's records a `team_id`, load them through `currentTeam(user)`, and answer `denyAsNotFound()` in their policy when the user is not on the record's team.
<!-- @end -->
<!-- @social-login -->
- Social login: `app/http/handlers/auth/social-login.ts` signs in with every provider that has a client ID in `.env` (`config/services.ts`), and keeps the accounts in `social_accounts`. A new account joins the user with its address only when both the provider and this application have verified it. A user who signed up with a provider has no password (`user.password` is `null`) until they set one in the settings, so check for one before asking for it. The guide: `socialite.md`.
<!-- @end -->

## Authentication

- In a handler: `auth.user()` is the `User` or `null`, `auth.userOrFail()` the `User` (a guest gets the login page or 401), and `auth.check()` and `auth.id()` are also available, all from `mimarjs/auth`. `Register` in `bootstrap/app.ts` types them as this application's `User`.
- Protect routes with middleware on a group, never with a check inside a handler: `route.group({ middleware: [authenticate()] }, (route) => { … })`.
- Passwords: `password: column.password()` on the model holds the hash. A `Password` (from `v.password()` or `new Password(text)`) is hashed when written. Check one with `hash.check(form.password, user.password)` from `mimarjs/hash`. Change one with `auth.updatePassword(user, form.password)`, which signs out other devices.
- How strong a new password must be is the application's password defaults (`app.validation().passwords()`, in the `validation-and-input` skill), which every `v.password()` follows unless it sets a strength of its own (`min`, `mixedCase`, …). A field that checks an existing password (sign-in, current password, account deletion) keeps `v.password().required().min(1)`, so a password chosen under older rules still works.
- Limit attempts on sign-in, reset and verification routes: `.middleware(throttle({ perMinute: 6 }))` from `mimarjs/http`, or `rateLimit.hit(key, { perMinute: 5 })` for a key of your own (as `auth/login.ts` does per email and IP).
- One session guard and one `User` model. A role is a column on `users`, checked in policies.

## Authorization: policies

- Authentication is not authorization, and validation is not authorization: check permission explicitly on every protected action.
- One policy per model in `app/policies/<model>-policy.ts` (`npx mimar make:policy Post`). An ability takes the user first, then the records, and returns `true`/`false`, `deny('message')` (403) or `denyAsNotFound()` (404).
- Answer `denyAsNotFound()` when the user should not learn that the record exists: another user's draft, another team's invoice. Load the record first, then authorize, so a missing record and a forbidden one give the same 404.
- Check with the function itself, not a string: `await authorize(PostPolicy.update, post)` throws the right response; `await can(PostPolicy.update, post)` returns a boolean, to pass to a page (`canEdit`). A misspelled ability does not compile.
- An ability never runs for a guest unless it is wrapped: `view: allowGuests((user, post: Post) => post.isPublished() || user?.id === post.userId)`.
- `before(user, ability)` in the policy runs first; return `true` to allow everything (an admin), nothing to let the ability decide.
- When a record belongs to the user by nature, find it through the user and skip the policy: `Post.query().where('userId', auth.userOrFail().id).fromRoute(request, 'post')`.
- Inputs authorize too: `input({ … }).authorize(() => can(PostPolicy.create))`.

```ts
import { definePolicy, deny, denyAsNotFound } from 'mimarjs/auth'
import type { Post } from 'app/models/post'
import type { User } from 'app/models/user'

export const PostPolicy = definePolicy({
    view: (user: User, post: Post) => post.isPublished() || user.id === post.userId || denyAsNotFound(),
    create: (user: User) => user.hasVerifiedEmail() || deny('Verify your email address before you write.'),
    update: (user: User, post: Post) => user.id === post.userId || denyAsNotFound(),
    delete: (user: User, post: Post) => user.id === post.userId || denyAsNotFound(),
    publish: (user: User, post: Post) => {
        if (user.id !== post.userId) return denyAsNotFound()
        return !post.isPublished() || deny('This post is already published.')
    },
})
```

A refusal that depends on the record's state (publishing a published post, archiving an archived project) is an ability too: owner first (`denyAsNotFound()`), then the state (`deny(…)`, a 403). Pass `canPublish: await can(PostPolicy.publish, post)` to the page to show the button only when it would work.

In a handler:

```ts
import { authorize } from 'mimarjs/auth'
import type { HttpRequest } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { Post } from 'app/models/post'
import { PostPolicy } from 'app/policies/post-policy'

export async function edit(request: HttpRequest<{ post: string }>) {
    const post = await Post.fromRoute(request, 'post')
    await authorize(PostPolicy.update, post)
    return inertia.render('Posts/Edit', { post })
}
```

## API tokens

For a mobile app or another client, run `npx mimar install:api`. It writes the `ApiToken` model and its migration, the `apiToken` middleware, `routes/api.ts` with `POST /api/tokens` (email, password and device name in, a token out), `GET /api/user` and `DELETE /api/tokens/current`, and their tests. It also mounts the routes in `bootstrap/app.ts`. Then run `npx mimar migrate`. A client sends `Authorization: Bearer <token>`. Put new API routes in the `[apiToken, authenticate()]` group of `routes/api.ts`, answer with `json(…)`, `created(…)` and `noContent()`, and authorize with the same policies. `authentication.md` shows how to add abilities to tokens.
<!-- @two-factor -->

With two-factor authentication on, a user who sends the password alone gets a 422 on `code`, so the client asks for a code and posts again with `code` or `recoveryCode`. Turning it on does not revoke the user's earlier tokens: to do that, delete them in `update` of `app/http/handlers/settings/two-factor.ts`, where the code is confirmed.
<!-- @end -->
