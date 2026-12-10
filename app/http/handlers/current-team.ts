import { auth, authorize } from 'mimarjs/auth'
import { back, type HttpRequest } from 'mimarjs/http'
import { authenticated, input, v } from 'mimarjs/validation'
import { Team } from 'app/models/team'
import { TeamPolicy } from 'app/policies/team-policy'

const SwitchTeam = input({ team: v.number().required().integer() }).authorize(authenticated)

/** Switches the team the user works in, from the menu in the header. */
export async function update(request: HttpRequest) {
    const form = await request.validate(SwitchTeam)
    const team = await Team.findOrFail(form.team)
    await authorize(TeamPolicy.view, team)
    await auth.userOrFail().update({ currentTeamId: team.id })
    return back()
}
