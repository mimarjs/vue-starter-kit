import { defineMigration, schema } from 'mimarjs/schema'
import { session } from 'mimarjs/session'

export default defineMigration(async () => {
    await schema.create('users', (table) => {
        table.id()
        table.string('name')
        table.string('email').unique()
        table.timestamp('email_verified_at').nullable()
        // @social-login
        // Null for a user who signed up through a social login provider, until they set one.
        table.string('password').nullable()
        // @else
        // table.string('password')
        // @end
        table.rememberToken()
        table.timestamps()
    })

    // The sessions of SESSION_DRIVER=database.
    await session.createTable()
})
