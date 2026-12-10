import { auth } from 'mimarjs/auth'
import { type HttpRequest, rateLimit } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { redirectRoute } from 'mimarjs/routing'
import { anyone, input, v, ValidationError } from 'mimarjs/validation'
import { signIn } from 'app/actions/sign-in'
import * as socialLogin from 'app/http/handlers/auth/social-login' // @social-login
import { email } from 'app/http/inputs/email'
import * as welcome from 'app/http/handlers/welcome'

const Login = input({
    email: email(),
    // Any length: signing in checks a password, it does not judge it.
    password: v.password().required().min(1),
    remember: v.boolean(),
}).authorize(anyone)

export function create(_request: HttpRequest) {
    // @social-login
    return inertia.render('Auth/Login', { providers: socialLogin.providers() })
    // @else
    // return inertia.render('Auth/Login')
    // @end
}

/**
 * Checks the address and password, then signs in: see app/actions/sign-in.ts. Five wrong tries a minute for one address
 * from one IP, then a wait; the right password clears the count.
 */
export async function store(request: HttpRequest) {
    const form = await request.validate(Login)
    const key = `login:${form.email}|${request.ip}`
    const attempt = await rateLimit.hit(key, { perMinute: 5 })
    if (!attempt.allowed) {
        throw ValidationError.withMessages({ email: `Too many attempts. Try again in ${attempt.retryAfter} seconds.` })
    }
    const user = await auth.validate({ email: form.email, password: form.password })
    if (user === null) throw ValidationError.withMessages({ email: 'These credentials do not match our records.' })
    await rateLimit.clear(key)
    return signIn(user, { remember: form.remember === true })
}

export async function destroy(_request: HttpRequest) {
    await auth.logout()
    return redirectRoute(welcome.show)
}
