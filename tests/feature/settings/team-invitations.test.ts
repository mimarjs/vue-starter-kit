import assert from 'node:assert/strict'
import { type MailFake, mail } from 'mimarjs/mail'
import type { TestApplication } from 'mimarjs/testing'
import { createTeam } from 'app/actions/teams'
import { unverified, users } from 'app/database/factories/user'
import { TeamInvitationMail } from 'app/mail/team-invitation'
import { Membership } from 'app/models/membership'
import { TeamInvitation } from 'app/models/team-invitation'
import { User } from 'app/models/user'
import { test } from 'app/tests/setup'

/** Ada, who owns Engines, and a client signed in as her. */
async function engines(app: TestApplication) {
    const ada = await app.create(users, { name: 'Ada Lovelace', email: 'ada@example.com' })
    const team = await createTeam(ada, 'Engines')
    return { ada, team, client: app.actingAs(ada) }
}

/** The path of the link in the last invitation mailed. */
function invitationLink(sent: MailFake): string {
    const message = sent.sent(TeamInvitationMail).at(-1)
    assert.ok(message !== undefined, 'an invitation was mailed')
    const url = new URL(message.data.url)
    return `${url.pathname}${url.search}`
}

test('an invitation is mailed; its link adds the user it was sent to, with its role, and works once', async (app) => {
    const sent = mail.fake()
    const { team, client } = await engines(app)
    const invited = await client.from(`/settings/teams/${team.id}`).post(`/settings/teams/${team.id}/invitations`, {
        form: { email: 'Grace@Example.com', role: 'admin' },
    })
    invited.assertRedirect(`/settings/teams/${team.id}`).assertFlash('status', 'An invitation is on its way to grace@example.com.')
    sent.assertSentTimes(TeamInvitationMail, 1)
    assert.ok(sent.sent(TeamInvitationMail)[0]?.hasTo('grace@example.com'))
    ;(await client.get(`/settings/teams/${team.id}`)).assertInertia('Settings/Team', (page) =>
        page.has('invitations', 1).where('invitations.0.email', 'grace@example.com'),
    )
    const link = invitationLink(sent)

    // A guest signs in first; a user it was not sent to cannot use it.
    ;(await app.get(link)).assertRedirect('/login')
    ;(await app.actingAs(await app.create(users)).get(link)).assertForbidden()

    const grace = await app.create(users, { name: 'Grace Hopper', email: 'grace@example.com' })
    ;(await app.actingAs(grace).get(link)).assertRedirect('/dashboard').assertFlash('status', 'You have joined Engines.')
    assert.equal((await Membership.query().where('teamId', team.id).where('userId', grace.id).firstOrFail()).role, 'admin')
    assert.equal((await User.findOrFail(grace.id)).currentTeamId, team.id)
    assert.equal(await TeamInvitation.query().count(), 0)
    ;(await app.actingAs(grace).get(link)).assertNotFound()
})

test('the link must be the one mailed, within seven days, opened by a verified user', async (app) => {
    const sent = mail.fake()
    const { team, client } = await engines(app)
    await client.post(`/settings/teams/${team.id}/invitations`, { form: { email: 'grace@example.com', role: 'member' } })
    const link = invitationLink(sent)
    const grace = await app.create(unverified, { email: 'grace@example.com' })
    ;(await app.actingAs(grace).get(link)).assertRedirect('/verify-email')
    await grace.update({ emailVerifiedAt: Temporal.Now.instant() })
    ;(await app.actingAs(grace).get(link.replace('signature=', 'signature=0'))).assertForbidden()
    app.travel('7 days')
    app.travel('1 minute')
    ;(await app.actingAs(grace).get(link)).assertForbidden()
    assert.equal(await Membership.query().where('userId', grace.id).where('teamId', team.id).count(), 0)
})

test('no second invitation, none for a member, and a cancelled one no longer works', async (app) => {
    const sent = mail.fake()
    const { team, client } = await engines(app)
    const invite = (email: string) => client.post(`/settings/teams/${team.id}/invitations`, { form: { email, role: 'member' } })
    await invite('grace@example.com')
    ;(await invite('grace@example.com')).assertInvalid({ email: 'They have been invited already.' })
    ;(await invite('ada@example.com')).assertInvalid({ email: 'They are on the team already.' })
    ;(await client.post(`/settings/teams/${team.id}/invitations`, { form: { email: 'x@example.com', role: 'owner' } })).assertInvalid({
        role: 'The selected role is invalid.',
    })

    const invitation = await TeamInvitation.query().where('email', 'grace@example.com').firstOrFail()
    ;(await client.from(`/settings/teams/${team.id}`).delete(`/settings/teams/${team.id}/invitations/${invitation.id}`))
        .assertRedirect(`/settings/teams/${team.id}`)
        .assertFlash('status', 'The invitation to grace@example.com is cancelled.')
    const grace = await app.create(users, { email: 'grace@example.com' })
    ;(await app.actingAs(grace).get(invitationLink(sent))).assertNotFound()
})

test('a member cannot invite; another team’s invitation is not found', async (app) => {
    mail.fake()
    const { team, client } = await engines(app)
    const grace = await app.create(users, { email: 'grace@example.com' })
    await Membership.create({ teamId: team.id, userId: grace.id, role: 'member' })
    const asGrace = app.actingAs(grace)
    ;(
        await asGrace.post(`/settings/teams/${team.id}/invitations`, { form: { email: 'eve@example.com', role: 'member' } })
    ).assertForbidden()
    // Grace's own team invites Eve: Ada, an owner of another team, cannot cancel that through hers.
    const theirs = await createTeam(grace, 'Compilers')
    const invitation = await TeamInvitation.create({ teamId: theirs.id, email: 'eve@example.com', role: 'member' })
    ;(await client.delete(`/settings/teams/${team.id}/invitations/${invitation.id}`)).assertNotFound()
    assert.notEqual(await TeamInvitation.find(invitation.id), null)
})
