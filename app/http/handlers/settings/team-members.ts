import { auth, authorize } from 'mimarjs/auth'
import { back, type HttpRequest } from 'mimarjs/http'
import { redirectRoute } from 'mimarjs/routing'
import { authenticated, input, v } from 'mimarjs/validation'
import * as dashboard from 'app/http/handlers/dashboard'
import { Team } from 'app/models/team'
import { TeamPolicy } from 'app/policies/team-policy'

const ChangeRole = input({ role: v.enum(['admin', 'member']).required() }).authorize(authenticated)

/** The member a route names, on the team it names: a 404 for anyone else. */
async function memberOf(request: HttpRequest<{ team: string; user: string }>) {
    const team = await Team.fromRoute(request, 'team')
    await authorize(TeamPolicy.view, team)
    const membership = await team.related('memberships').with('user').fromRoute(request, 'user', 'userId')
    return { team, membership }
}

/** Makes a member an admin, or an admin a member. The owner's role stays. */
export async function update(request: HttpRequest<{ team: string; user: string }>) {
    const { team, membership } = await memberOf(request)
    await authorize(TeamPolicy.manageMember, team, membership)
    const form = await request.validate(ChangeRole)
    await membership.update({ role: form.role })
    return back().with('status', `${membership.user.name} is now ${form.role === 'admin' ? 'an admin' : 'a member'}.`)
}

/** Removes a member from the team; or, when the member is the user, leaves it. */
export async function destroy(request: HttpRequest<{ team: string; user: string }>) {
    const { team, membership } = await memberOf(request)
    if (membership.userId === auth.userOrFail().id) {
        await authorize(TeamPolicy.leave, team)
        await membership.delete()
        return redirectRoute(dashboard.show).with('status', `You have left ${team.name}.`)
    }
    await authorize(TeamPolicy.manageMember, team, membership)
    await membership.delete()
    return back().with('status', `${membership.user.name} is no longer on the team.`)
}
