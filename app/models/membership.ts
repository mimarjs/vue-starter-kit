import { belongsTo, column, Model } from 'mimarjs/model'
import { Team } from 'app/models/team'
import { User } from 'app/models/user'

/**
 * What a member may do. The owner, who made the team, may do everything; an admin may rename it, invite people and
 * manage its members; a member works in it.
 */
export const roles = ['owner', 'admin', 'member'] as const

export type Role = (typeof roles)[number]

/** A user on a team, with their role. */
export class Membership extends Model('memberships', {
    id: column.id(),
    teamId: column.foreignId(),
    userId: column.foreignId(),
    role: column.enum(roles),
    ...column.timestamps(),
}) {
    override relations() {
        return { team: belongsTo(() => Team), user: belongsTo(() => User) }
    }
}
