import { belongsTo, column, Model } from 'mimarjs/model'
import { Team } from 'app/models/team'

/** An invitation to join a team, mailed to an address, with the role its member will have. */
export class TeamInvitation extends Model('team_invitations', {
    id: column.id(),
    teamId: column.foreignId(),
    email: column.string(),
    role: column.enum(['admin', 'member']),
    ...column.timestamps(),
}) {
    override relations() {
        return { team: belongsTo(() => Team) }
    }
}
