import { now } from 'mimarjs' // @two-factor
import { twoFactor } from 'mimarjs/auth' // @two-factor
import { defineFactory } from 'mimarjs/factory'
import { Password } from 'mimarjs/hash'
import { User } from 'app/models/user'

/** Users who verified their address, with the password “password”. */
export const users = defineFactory(User, (fake) => ({
    name: fake.name(),
    email: fake.unique.email().toLowerCase(),
    emailVerifiedAt: fake.past(),
    password: new Password('password'),
}))

/** Users who have not verified their address yet. */
export const unverified = users.state({ emailVerifiedAt: null })
// @two-factor

/** Users with two-factor authentication on. A test signs in with `twoFactor.code(user.twoFactorSecret!)`. */
export const withTwoFactor = users.state(() => ({
    twoFactorSecret: twoFactor.generateSecret(),
    twoFactorRecoveryCodes: twoFactor.recoveryCodes(),
    twoFactorConfirmedAt: now(),
}))
// @end
