import { auth, authorize, can } from 'mimarjs/auth'
import { back, type HttpRequest } from 'mimarjs/http'
import { mail } from 'mimarjs/mail'
import { redirectRoute, temporarySignedRoute } from 'mimarjs/routing'
import { input, v, ValidationError } from 'mimarjs/validation'
import * as dashboard from 'app/http/handlers/dashboard'
import { email } from 'app/http/inputs/email'
import { TeamInvitationMail } from 'app/mail/team-invitation'
import { Membership } from 'app/models/membership'
import { Team } from 'app/models/team'
import { TeamInvitation } from 'app/models/team-invitation'
import { User } from 'app/models/user'
import { TeamPolicy } from 'app/policies/team-policy'

const Invite = (team: Team) =>
    input({ email: email(), role: v.enum(['admin', 'member']).required() }).authorize(() => can(TeamPolicy.update, team))

/** Invites someone by email: the mail's link, good for seven days, adds them to the team. */
export async function store(request: HttpRequest<{ team: string }>) {
    const team = await Team.fromRoute(request, 'team')
    await authorize(TeamPolicy.update, team)
    const form = await request.validate(Invite(team))
    const member = await User.query()
        .where('email', form.email)
        .whereIn('id', Membership.query().select('userId').where('teamId', team.id))
        .exists()
    if (member) throw ValidationError.withMessages({ email: 'They are on the team already.' })
    if (await team.related('invitations').where('email', form.email).exists()) {
        throw ValidationError.withMessages({ email: 'They have been invited already.' })
    }
    const invitation = await TeamInvitation.create({ teamId: team.id, email: form.email, role: form.role })
    const url = temporarySignedRoute(accept, '7 days', { invitation: invitation.id })
    await mail.to(form.email).send(TeamInvitationMail.with({ team: team.name, url }))
    return back().with('status', `An invitation is on its way to ${form.email}.`)
}

/** Cancels an invitation: its link no longer works. */
export async function destroy(request: HttpRequest<{ team: string; invitation: string }>) {
    const team = await Team.fromRoute(request, 'team')
    await authorize(TeamPolicy.update, team)
    const invitation = await team.related('invitations').fromRoute(request, 'invitation')
    await invitation.delete()
    return back().with('status', `The invitation to ${invitation.email} is cancelled.`)
}

/** The link in the mail: the signed-in user it was sent to joins the team, and works in it. */
export async function accept(request: HttpRequest<{ invitation: string }>) {
    const invitation = await TeamInvitation.query().with('team').fromRoute(request, 'invitation')
    await authorize(TeamPolicy.join, invitation)
    const user = auth.userOrFail()
    const joined = await Membership.query().where('teamId', invitation.teamId).where('userId', user.id).exists()
    if (!joined) await Membership.create({ teamId: invitation.teamId, userId: user.id, role: invitation.role })
    await invitation.delete()
    await user.update({ currentTeamId: invitation.teamId })
    return redirectRoute(dashboard.show).with('status', `You have joined ${invitation.team.name}.`)
}
