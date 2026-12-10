import { defineTests } from 'mimarjs/testing'
import { app } from 'app/bootstrap/app'

/**
 * The test application is the real one, with these differences. Each test runs in a transaction on a test database,
 * rolled back when it ends: SQLite in memory, or a copy of the PostgreSQL or MySQL database DATABASE_URL names.
 */
export const test = defineTests(app, {
    env: {
        LOG_CHANNEL: 'null',
        // The cheapest hashing, for speed: the factories hash a password for every user.
        HASH_COST: 'low',
        SESSION_DRIVER: 'memory',
        INERTIA_SSR: 'false',
        // @social-login
        // One social login provider set up, so the sign-in pages show its button. socialite.fake() stands in for it.
        GITHUB_CLIENT_ID: 'test-client-id',
        GITHUB_CLIENT_SECRET: 'test-client-secret',
        // @end
    },
    refreshDatabase: true,
    // Pages render without a Vite build: vite() writes no tags.
    withoutVite: true,
    // A request to another service that no http.fake() route answers fails the test, so no test reaches the network.
    preventStrayRequests: true,

    // Bindings that every test replaces. One test replaces one for itself with app.swap(Key, fake).
    register(_app) {
        // app.instance(Stripe, new FakeStripe())
    },
})
