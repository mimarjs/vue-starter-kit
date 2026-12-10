import { column, hasMany, Model } from 'mimarjs/model'
import { Membership } from 'app/models/membership'
import { TeamInvitation } from 'app/models/team-invitation'

/** A team: its members, each with a role, and the invitations waiting to be accepted. */
export class Team extends Model('teams', {
    id: column.id(),
    name: column.string(),
    personal: column.boolean(),
    ...column.timestamps(),
}) {
    override relations() {
        return { memberships: hasMany(() => Membership), invitations: hasMany(() => TeamInvitation) }
    }
}
