import { column, Model } from 'mimarjs/model'

export class User extends Model('users', {
    id: column.id(),
    name: column.string(),
    email: column.string(),
    emailVerifiedAt: column.timestamp().nullable(),
    // @social-login
    password: column.password().nullable(),
    // @else
    // password: column.password(),
    // @end
    rememberToken: column.string().nullable().hidden(),
    currentTeamId: column.foreignId().nullable(), // @teams
    // @two-factor
    twoFactorSecret: column.encrypted().nullable(),
    twoFactorRecoveryCodes: column.encrypted<string[]>().nullable(),
    twoFactorConfirmedAt: column.timestamp().nullable(),
    // @end
    ...column.timestamps(),
}) {
    hasVerifiedEmail(): boolean {
        return this.emailVerifiedAt !== null
    }
}
