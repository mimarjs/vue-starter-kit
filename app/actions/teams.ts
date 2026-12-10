// Teams: a new user's personal team, making a team, the team a user works in, and their role on a team.
import { db } from 'mimarjs/db'
import { Membership, type Role } from 'app/models/membership'
import { Team } from 'app/models/team'
import type { User } from 'app/models/user'

/** A new team with `user` as its owner, which becomes the team they work in. */
export async function createTeam(user: User, name: string, options: { personal?: boolean } = {}): Promise<Team> {
    return db.transaction(async () => {
        const team = await Team.create({ name, personal: options.personal === true })
        await Membership.create({ teamId: team.id, userId: user.id, role: 'owner' })
        await user.update({ currentTeamId: team.id })
        return team
    })
}

/** The team made for a new user: “Ada’s Team”. */
export function createPersonalTeam(user: User): Promise<Team> {
    return createTeam(user, `${user.name.split(' ')[0]}’s Team`, { personal: true })
}

/** The user's role on the team, or null when they are not on it. */
export async function roleOn(user: User, team: Team): Promise<Role | null> {
    const membership = await Membership.query().where('teamId', team.id).where('userId', user.id).first()
    return membership?.role ?? null
}

/** The teams the user is on, by name, with their role on each. */
export async function teamsOf(user: User) {
    const memberships = await Membership.query().with('team').where('userId', user.id).get()
    return memberships
        .map(({ team, role }) => ({ id: team.id, name: team.name, personal: team.personal, role }))
        .sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * The team the user works in: their current team while they are on it, or else their personal team. A user with no
 * team at all, such as one a factory made, gets their personal team now.
 */
export async function currentTeam(user: User): Promise<Team> {
    if (user.currentTeamId !== null && (await Membership.query().where('teamId', user.currentTeamId).where('userId', user.id).exists())) {
        return Team.findOrFail(user.currentTeamId)
    }
    const personal = await Team.query()
        .where('personal', true)
        .whereIn('id', Membership.query().select('teamId').where('userId', user.id).where('role', 'owner'))
        .first()
    if (personal === null) return createPersonalTeam(user)
    await user.update({ currentTeamId: personal.id })
    return personal
}

/** Deletes the teams the user owns, as their account is deleted. Their members are left with their other teams. */
export async function deleteOwnedTeams(user: User): Promise<void> {
    const owned = await Membership.query().where('userId', user.id).where('role', 'owner').get()
    await Team.query()
        .whereIn(
            'id',
            owned.map((membership) => membership.teamId),
        )
        .delete()
}
