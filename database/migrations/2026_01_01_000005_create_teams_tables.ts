import { defineMigration, schema } from 'mimarjs/schema'

// Teams: each user has a personal team, and can make more and invite people to them. A member's role is owner, admin
// or member. The team a user works in now is their current team.
export default defineMigration(async () => {
    await schema.create('teams', (table) => {
        table.id()
        table.string('name')
        // The team made for each user when they sign up, which is deleted only with them.
        table.boolean('personal').default(false)
        table.timestamps()
    })
    await schema.create('memberships', (table) => {
        table.id()
        table.foreignId('team_id').constrained().cascadeOnDelete()
        table.foreignId('user_id').constrained().cascadeOnDelete()
        table.string('role')
        table.timestamps()
        table.unique(['team_id', 'user_id'])
    })
    await schema.create('team_invitations', (table) => {
        table.id()
        table.foreignId('team_id').constrained().cascadeOnDelete()
        table.string('email')
        table.string('role')
        table.timestamps()
        table.unique(['team_id', 'email'])
    })
    await schema.alter('users', (table) => {
        table.foreignId('current_team_id').nullable().constrained('teams').nullOnDelete()
    })
})
