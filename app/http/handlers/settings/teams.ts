import { auth, authorize, can } from 'mimarjs/auth'
import { back, type HttpRequest } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { redirectRoute } from 'mimarjs/routing'
import { authenticated, input, v } from 'mimarjs/validation'
import { createTeam, roleOn, teamsOf } from 'app/actions/teams'
import { Membership } from 'app/models/membership'
import { Team } from 'app/models/team'
import { TeamInvitation } from 'app/models/team-invitation'
import { TeamPolicy } from 'app/policies/team-policy'

const TeamName = input({ name: v.string().required().max(255) }).authorize(authenticated)

/** The user's teams, and the form that makes a new one. */
export async function index(_request: HttpRequest) {
    return inertia.render('Settings/Teams', { teams: await teamsOf(auth.userOrFail()) })
}

/** Makes a team that the user owns, and switches to it. */
export async function store(request: HttpRequest) {
    const form = await request.validate(TeamName)
    const team = await createTeam(auth.userOrFail(), form.name)
    return redirectRoute(show, { team: team.id }).with('status', `${team.name} is made, and you are working in it.`)
}

/** A team's page: its name, its members and their roles, and the invitations waiting. */
export async function show(request: HttpRequest<{ team: string }>) {
    const team = await Team.fromRoute(request, 'team')
    await authorize(TeamPolicy.view, team)
    const memberships = await Membership.query().with('user').where('teamId', team.id).get()
    const invitations = await TeamInvitation.query().where('teamId', team.id).orderBy('email').get()
    return inertia.render('Settings/Team', {
        team: { id: team.id, name: team.name, personal: team.personal },
        role: await roleOn(auth.userOrFail(), team),
        members: memberships
            .map(({ user, role }) => ({ id: user.id, name: user.name, email: user.email, role }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        invitations: invitations.map(({ id, email, role }) => ({ id, email, role })),
        can: { update: await can(TeamPolicy.update, team), delete: await can(TeamPolicy.delete, team) },
    })
}

/** Renames the team. */
export async function update(request: HttpRequest<{ team: string }>) {
    const team = await Team.fromRoute(request, 'team')
    await authorize(TeamPolicy.update, team)
    const form = await request.validate(TeamName)
    await team.update({ name: form.name })
    return back().with('status', 'The team’s name is saved.')
}

/** Deletes the team, its memberships and its invitations. Its members work in another of their teams. */
export async function destroy(request: HttpRequest<{ team: string }>) {
    const team = await Team.fromRoute(request, 'team')
    await authorize(TeamPolicy.delete, team)
    await team.delete()
    return redirectRoute(index).with('status', `${team.name} is deleted.`)
}
