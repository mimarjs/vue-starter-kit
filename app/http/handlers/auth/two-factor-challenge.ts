import { auth, twoFactor } from 'mimarjs/auth'
import { type HttpRequest, rateLimit } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { redirectRoute } from 'mimarjs/routing'
import { session } from 'mimarjs/session'
import { anyone, input, v, ValidationError } from 'mimarjs/validation'
import * as dashboard from 'app/http/handlers/dashboard'
import { User } from 'app/models/user'
import * as login from './login.ts'

/** The session's record of a sign-in that waits for its code: the user, and whether to remember them. */
export const pendingLogin = 'login.pending'

const Challenge = input({
    code: v.string().max(16),
    recoveryCode: v.string().max(64),
}).authorize(anyone)

/** The user whose password was right, if they still have two-factor authentication on. */
async function pending(): Promise<{ user: User; remember: boolean } | null> {
    const record = session.get<{ id: number; remember: boolean }>(pendingLogin)
    if (record === undefined) return null
    const user = await User.find(record.id)
    if (user === null || user.twoFactorConfirmedAt === null || user.twoFactorSecret === null) return null
    return { user, remember: record.remember }
}

/** The page that asks for the code, after the password. Without a sign-in waiting for one, the login page. */
export async function create(_request: HttpRequest) {
    if ((await pending()) === null) return redirectRoute(login.create)
    return inertia.render('Auth/TwoFactorChallenge')
}

/**
 * Signs in with a code from the authenticator app, or with a recovery code, which is used up. Five wrong tries a minute
 * for the user, then a wait.
 */
export async function store(request: HttpRequest) {
    const waiting = await pending()
    if (waiting === null) return redirectRoute(login.create)
    const { user, remember } = waiting
    const form = await request.validate(Challenge)
    const field = form.recoveryCode ? 'recoveryCode' : 'code'
    const key = `two-factor:${user.id}`
    const attempt = await rateLimit.hit(key, { perMinute: 5 })
    if (!attempt.allowed) {
        throw ValidationError.withMessages({ [field]: `Too many attempts. Try again in ${attempt.retryAfter} seconds.` })
    }
    if (form.recoveryCode) {
        const left = twoFactor.redeemRecoveryCode(user.twoFactorRecoveryCodes ?? [], form.recoveryCode)
        if (left === null) throw ValidationError.withMessages({ recoveryCode: 'The recovery code is invalid.' })
        await user.update({ twoFactorRecoveryCodes: left })
    } else if (!(await twoFactor.verify(user.twoFactorSecret!, form.code ?? ''))) {
        throw ValidationError.withMessages({ code: 'The code is invalid.' })
    }
    await rateLimit.clear(key)
    session.forget(pendingLogin)
    await auth.login(user, { remember })
    return auth.redirectIntended(dashboard.show)
}
