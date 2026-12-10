import assert from 'node:assert/strict'
import { mail } from 'mimarjs/mail'
import type { TestApplication } from 'mimarjs/testing'
import { createTeam } from 'app/actions/teams'
import { users } from 'app/database/factories/user'
import { Membership } from 'app/models/membership'
import { Team } from 'app/models/team'
import { User } from 'app/models/user'
import { test } from 'app/tests/setup'

/** Ada, who owns Engines, and Grace, a member of it. */
async function engines(app: TestApplication) {
    const ada = await app.create(users, { name: 'Ada Lovelace', email: 'ada@example.com' })
    const grace = await app.create(users, { name: 'Grace Hopper', email: 'grace@example.com' })
    const team = await createTeam(ada, 'Engines')
    await Membership.create({ teamId: team.id, userId: grace.id, role: 'member' })
    return { ada, grace, team }
}

async function roleOf(team: Team, user: User) {
    return (await Membership.query().where('teamId', team.id).where('userId', user.id).first())?.role ?? null
}

test('signing up makes a personal team, the one the new user works in', async (app) => {
    mail.fake()
    const form = { name: 'Ada Lovelace', email: 'ada@example.com', password: 'correct-horse', passwordConfirmation: 'correct-horse' }
    ;(await app.post('/register', { form })).assertRedirect('/dashboard')
    const ada = await User.query().where('email', 'ada@example.com').firstOrFail()
    const team = await Team.findOrFail(ada.currentTeamId!)
    assert.deepEqual([team.name, team.personal], ['Ada’s Team', true])
    assert.equal(await roleOf(team, ada), 'owner')
})

test('a user makes a team, works in it, and switches back to another of theirs', async (app) => {
    const ada = await app.create(users, { name: 'Ada Lovelace' })
    const client = app.actingAs(ada)
    // A user from before teams, or from a factory, gets their personal team on their first page.
    ;(await client.get('/dashboard')).assertInertia('Dashboard', (page) => page.where('teams.current.name', 'Ada’s Team'))
    const personal = await Team.query().where('name', 'Ada’s Team').firstOrFail()

    const made = await client.post('/settings/teams', { form: { name: 'Engines' } })
    const team = await Team.query().where('name', 'Engines').firstOrFail()
    made.assertRedirect(`/settings/teams/${team.id}`).assertFlash('status', 'Engines is made, and you are working in it.')
    ;(await client.get('/settings/teams')).assertInertia('Settings/Teams', (page) =>
        page.where('teams.all', [
            { id: personal.id, name: 'Ada’s Team', personal: true, role: 'owner' },
            { id: team.id, name: 'Engines', personal: false, role: 'owner' },
        ]),
    )
    ;(await client.get('/dashboard')).assertInertia('Dashboard', (page) => page.where('teams.current.name', 'Engines').has('teams.all', 2))
    ;(await client.from('/dashboard').put('/current-team', { form: { team: personal.id } })).assertRedirect('/dashboard')
    ;(await client.get('/dashboard')).assertInertia('Dashboard', (page) => page.where('teams.current.name', 'Ada’s Team'))
})

test('a team is not found by anyone not on it', async (app) => {
    const { team } = await engines(app)
    const eve = app.actingAs(await app.create(users))
    ;(await eve.get(`/settings/teams/${team.id}`)).assertNotFound()
    ;(await eve.patch(`/settings/teams/${team.id}`, { form: { name: 'Mine' } })).assertNotFound()
    ;(await eve.delete(`/settings/teams/${team.id}`)).assertNotFound()
    ;(await eve.put('/current-team', { form: { team: team.id } })).assertNotFound()
    ;(await eve.post(`/settings/teams/${team.id}/invitations`, { form: { email: 'eve@example.com', role: 'admin' } })).assertNotFound()
    assert.equal((await Team.findOrFail(team.id)).name, 'Engines')
})

test('a member sees the team; only its owner and admins change it, and only its owner deletes it', async (app) => {
    const { ada, grace, team } = await engines(app)
    const asGrace = app.actingAs(grace)
    ;(await asGrace.get(`/settings/teams/${team.id}`)).assertOk().assertInertia('Settings/Team', (page) =>
        page
            .where('role', 'member')
            .where('can', { update: false, delete: false })
            .where('members', [
                { id: ada.id, name: 'Ada Lovelace', email: 'ada@example.com', role: 'owner' },
                { id: grace.id, name: 'Grace Hopper', email: 'grace@example.com', role: 'member' },
            ]),
    )
    ;(await asGrace.patch(`/settings/teams/${team.id}`, { form: { name: 'Grace’s' } })).assertForbidden()
    ;(await asGrace.patch(`/settings/teams/${team.id}/members/${ada.id}`, { form: { role: 'member' } })).assertForbidden()

    // Made an admin, Grace renames the team, but cannot change its owner or delete it.
    ;(await app.actingAs(ada).patch(`/settings/teams/${team.id}/members/${grace.id}`, { form: { role: 'admin' } })).assertRedirect()
    assert.equal(await roleOf(team, grace), 'admin')
    ;(await asGrace.from(`/settings/teams/${team.id}`).patch(`/settings/teams/${team.id}`, { form: { name: 'Analytical Engines' } }))
        .assertRedirect(`/settings/teams/${team.id}`)
        .assertFlash('status', 'The team’s name is saved.')
    assert.equal((await Team.findOrFail(team.id)).name, 'Analytical Engines')
    ;(await asGrace.patch(`/settings/teams/${team.id}/members/${ada.id}`, { form: { role: 'member' } })).assertForbidden()
    ;(await asGrace.delete(`/settings/teams/${team.id}/members/${ada.id}`)).assertForbidden()
    ;(await asGrace.delete(`/settings/teams/${team.id}`)).assertForbidden()
    ;(await app.actingAs(ada).patch(`/settings/teams/${team.id}/members/${grace.id}`, { form: { role: 'owner' } })).assertInvalid({
        role: 'The selected role is invalid.',
    })
    assert.equal(await roleOf(team, ada), 'owner')
})

test('a member leaves, or is removed; the owner can do neither', async (app) => {
    const { ada, grace, team } = await engines(app)
    ;(await app.actingAs(ada).delete(`/settings/teams/${team.id}/members/${ada.id}`)).assertForbidden()
    ;(await app.actingAs(grace).delete(`/settings/teams/${team.id}/members/${grace.id}`))
        .assertRedirect('/dashboard')
        .assertFlash('status', 'You have left Engines.')
    assert.equal(await roleOf(team, grace), null)
    // Grace works in her own team again.
    ;(await app.actingAs(grace).get('/dashboard')).assertInertia('Dashboard', (page) => page.where('teams.current.name', 'Grace’s Team'))

    await Membership.create({ teamId: team.id, userId: grace.id, role: 'member' })
    ;(await app.actingAs(ada).from(`/settings/teams/${team.id}`).delete(`/settings/teams/${team.id}/members/${grace.id}`))
        .assertRedirect(`/settings/teams/${team.id}`)
        .assertFlash('status', 'Grace Hopper is no longer on the team.')
    assert.equal(await roleOf(team, grace), null)
    ;(await app.actingAs(ada).delete(`/settings/teams/${team.id}/members/${grace.id}`)).assertNotFound()
})

test('the owner deletes a team, never a personal one; its members work in another of their teams', async (app) => {
    const { ada, grace, team } = await engines(app)
    await grace.update({ currentTeamId: team.id })
    ;(await app.actingAs(ada).delete(`/settings/teams/${team.id}`))
        .assertRedirect('/settings/teams')
        .assertFlash('status', 'Engines is deleted.')
    assert.equal(await Team.find(team.id), null)
    assert.equal(await Membership.query().where('teamId', team.id).count(), 0)
    ;(await app.actingAs(grace).get('/dashboard')).assertInertia('Dashboard', (page) => page.where('teams.current.name', 'Grace’s Team'))

    // Ada's first page makes her personal team, which she cannot delete.
    ;(await app.actingAs(ada).get('/dashboard')).assertOk()
    const personal = await Team.query().where('name', 'Ada’s Team').firstOrFail()
    ;(await app.actingAs(ada).delete(`/settings/teams/${personal.id}`)).assertForbidden()
})

test('deleting an account deletes the teams it owns, and leaves the others', async (app) => {
    const { ada, grace, team } = await engines(app)
    const theirs = await createTeam(grace, 'Compilers')
    await Membership.create({ teamId: theirs.id, userId: ada.id, role: 'admin' })
    ;(await app.actingAs(ada).delete('/settings/profile', { form: { password: 'password' } })).assertRedirect('/')
    assert.equal(await Team.find(team.id), null)
    assert.notEqual(await Team.find(theirs.id), null)
    assert.equal(await Membership.query().where('userId', ada.id).count(), 0)
})
