import { belongsTo, column, Model } from 'mimarjs/model'
import { User } from 'app/models/user'

/** An account at a social login provider that signs its user in: `provider` is its name, such as `github`. */
export class SocialAccount extends Model('social_accounts', {
    id: column.id(),
    userId: column.foreignId(),
    provider: column.string(),
    providerId: column.string(),
    ...column.timestamps(),
}) {
    override relations() {
        return { user: belongsTo(() => User) }
    }
}
