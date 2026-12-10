import { defineMigration, schema } from 'mimarjs/schema'

// Social login: each account at a provider (GitHub, Google…) that signs a user in.
export default defineMigration(async () => {
    await schema.create('social_accounts', (table) => {
        table.id()
        table.foreignId('user_id').constrained().cascadeOnDelete()
        table.string('provider')
        table.string('provider_id')
        table.timestamps()
        table.unique(['provider', 'provider_id'])
    })
})
