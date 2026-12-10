import { auth } from 'mimarjs/auth'
import { hash } from 'mimarjs/hash'
import { back, type HttpRequest } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { authenticated, input, v, ValidationError } from 'mimarjs/validation'

const UpdatePassword = input({
    currentPassword: v.password().required().min(1),
    password: v.password().required().confirmed(),
}).authorize(authenticated)
// @social-login

const SetPassword = input({ password: v.password().required().confirmed() }).authorize(authenticated)
// @end

export function edit(_request: HttpRequest) {
    // @social-login
    // A user who signed up through a social login provider has no password to change yet: they set one.
    if (auth.userOrFail().password === null) return inertia.render('Settings/SetPassword')
    // @end
    return inertia.render('Settings/Password')
}

/** Changes the password, once the current one is given. Every other device is signed out; this one stays signed in. */
export async function update(request: HttpRequest) {
    // @social-login
    if (auth.userOrFail().password === null) {
        const form = await request.validate(SetPassword)
        await auth.updatePassword(auth.userOrFail(), form.password)
        return back().with('status', 'Your password has been set. You can sign in with it too.')
    }
    // @end
    const form = await request.validate(UpdatePassword)
    const user = auth.userOrFail()
    if (!(await hash.check(form.currentPassword, user.password))) {
        throw ValidationError.withMessages({ currentPassword: 'The password is incorrect.' })
    }
    await auth.updatePassword(user, form.password)
    return back().with('status', 'Your password has been changed.')
}
