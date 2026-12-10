import { auth } from 'mimarjs/auth'
import type { HttpRequest } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { authenticated, input, v } from 'mimarjs/validation'
import * as dashboard from 'app/http/handlers/dashboard'

const ConfirmPassword = input({ password: v.password().required().min(1) }).authorize(authenticated)

/** Where confirmPassword() sends a user who has not given their password for a while (AUTH_PASSWORD_TIMEOUT). */
export function create(_request: HttpRequest) {
    return inertia.render('Auth/ConfirmPassword')
}

/** Checks the password, then goes back to the page that asked for it. */
export async function store(request: HttpRequest) {
    const form = await request.validate(ConfirmPassword)
    await auth.confirmPassword(form.password)
    return auth.redirectIntended(dashboard.show)
}
