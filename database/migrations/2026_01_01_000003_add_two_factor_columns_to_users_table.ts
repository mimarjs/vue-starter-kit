import { defineMigration, schema } from 'mimarjs/schema'

// Two-factor authentication: the authenticator app's secret and the recovery codes, both encrypted, and when the user
// confirmed the setup with a code. It is on once confirmed.
export default defineMigration(async () => {
    await schema.alter('users', (table) => {
        table.text('two_factor_secret').nullable()
        table.text('two_factor_recovery_codes').nullable()
        table.timestamp('two_factor_confirmed_at').nullable()
    })
})
