import { auth, verification } from 'mimarjs/auth'
import type { HttpRequest } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { redirectRoute } from 'mimarjs/routing'
import { anyone, input, v } from 'mimarjs/validation'
import { createUser } from 'app/actions/create-user'
import * as dashboard from 'app/http/handlers/dashboard'
import { email } from 'app/http/inputs/email'
import * as socialLogin from 'app/http/handlers/auth/social-login' // @social-login
import { User } from 'app/models/user'
import * as emailVerification from './verification.ts'

const Register = input({
    name: v.string().required().max(255),
    email: email().unique(User, 'email'),
    password: v.password().required().confirmed(),
}).authorize(anyone)

export function create(_request: HttpRequest) {
    // @social-login
    return inertia.render('Auth/Register', { providers: socialLogin.providers() })
    // @else
    // return inertia.render('Auth/Register')
    // @end
}

/** Creates the account, signs it in, and mails the link that verifies the address. */
export async function store(request: HttpRequest) {
    const form = await request.validate(Register)
    const user = await createUser({ name: form.name, email: form.email, password: form.password })
    await auth.login(user)
    await verification.send(user, emailVerification.update)
    return redirectRoute(dashboard.show)
}
