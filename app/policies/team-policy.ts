import { definePolicy, deny, denyAsNotFound } from 'mimarjs/auth'
import { roleOn } from 'app/actions/teams'
import type { Membership } from 'app/models/membership'
import type { Team } from 'app/models/team'
import type { TeamInvitation } from 'app/models/team-invitation'
import type { User } from 'app/models/user'

// A team is not there for anyone who is not on it: 404, as for a team that does not exist.
export const TeamPolicy = definePolicy({
    /** Work in the team, and see its members. */
    view: async (user: User, team: Team) => (await roleOn(user, team)) !== null || denyAsNotFound(),

    /** Rename the team, invite people, and change or remove members: the owner and admins. */
    update: async (user: User, team: Team) => {
        const role = await roleOn(user, team)
        if (role === null) return denyAsNotFound()
        return role !== 'member' || deny('Only the team’s owner and admins can change it.')
    },

    /** Change a member's role or remove them: as update(), and never the owner. */
    manageMember: async (user: User, team: Team, member: Membership) => {
        const role = await roleOn(user, team)
        if (role === null) return denyAsNotFound()
        if (role === 'member') return deny('Only the team’s owner and admins can change it.')
        return member.role !== 'owner' || deny('The team’s owner keeps their place: to leave, delete the team.')
    },

    /** Leave the team: anyone on it but the owner. */
    leave: async (user: User, team: Team) => {
        const role = await roleOn(user, team)
        if (role === null) return denyAsNotFound()
        return role !== 'owner' || deny('The team’s owner cannot leave it: delete the team instead.')
    },

    /** Delete the team: its owner, unless it is their personal team. */
    delete: async (user: User, team: Team) => {
        const role = await roleOn(user, team)
        if (role === null) return denyAsNotFound()
        if (role !== 'owner') return deny('Only the team’s owner can delete it.')
        return !team.personal || deny('A personal team is deleted only with its owner’s account.')
    },

    /** Accept an invitation: the user it was mailed to. */
    join: (user: User, invitation: TeamInvitation) =>
        invitation.email === user.email || deny('This invitation was sent to another email address. Sign in with that one to accept it.'),
})
