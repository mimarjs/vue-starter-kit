# Mimar Vue starter kit

The application `npx create-mimar@latest my-app --starter vue` makes: a [Mimar](https://github.com/mimarjs/framework)
server with Vue pages through Inertia, sign-up and sign-in, password reset, email verification, and account settings. It
is the base application, [mimarjs/mimar](https://github.com/mimarjs/mimar), plus those pages. The
[React](https://github.com/mimarjs/react-starter-kit) and [Svelte](https://github.com/mimarjs/svelte-starter-kit) kits
have the same server, with their own pages. Everything here is yours to change.

## Starting

```sh
npm install
cp .env.example .env
npx mimar key:generate
npx mimar migrate
npm run dev
```

`npm run dev` runs the server, Vite and the route types together, and restarts the server when its code changes. Open
http://localhost:8000.

| Command         | Does                                                                     |
| --------------- | ------------------------------------------------------------------------ |
| `npm run dev`   | The server, Vite's development server, and the route types for the pages |
| `npm test`      | The tests in `tests/`                                                    |
| `npm run check` | Writes the route types, type-checks the server and the pages, and lints  |
| `npm run build` | The browser's assets and the server-rendering bundle                     |
| `npm start`     | The server, for production                                               |

An API for a mobile app or another client: `npx mimar install:api` adds bearer tokens, `routes/api.ts` under `/api`, and
their tests.
<!-- @teams -->

Teams: each user has a personal team and can make more, invite people by email, and give members a role, owner, admin
or member. `app/policies/team-policy.ts` says who may do what; the menu at the top switches teams.
<!-- @end -->
<!-- @two-factor -->

Two-factor authentication: in the settings, a user turns it on with an authenticator app and keeps recovery codes, and
signing in then asks for a code after the password.
<!-- @end -->
<!-- @social-login -->

Social login: give a provider's client ID and secret in `.env` (`GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, and the
same for Google, Microsoft, GitLab and the others in `config/services.ts`), and the sign-in and registration pages show
"Continue with GitHub".
<!-- @end -->

The guides for the installed version of the framework are in `node_modules/mimarjs/docs`; `npx mimar docs` lists them.

## Deploying

The `Dockerfile` builds one image for every process, and `compose.yaml` runs it as the server, a queue worker and the
scheduler, with PostgreSQL:

```sh
docker compose run --rm web node main.ts migrate --force
docker compose up
```

`npx mimar docs deployment` covers the release steps, a server without containers, and hardening.

## License

MIT
