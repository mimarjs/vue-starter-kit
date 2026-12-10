import { auth, verification } from 'mimarjs/auth'
import { hash } from 'mimarjs/hash'
import { back, type HttpRequest } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { redirectRoute } from 'mimarjs/routing'
import { authenticated, input, v, ValidationError } from 'mimarjs/validation'
import { deleteOwnedTeams } from 'app/actions/teams' // @teams
import * as emailVerification from 'app/http/handlers/auth/verification'
import * as welcome from 'app/http/handlers/welcome'
import { email } from 'app/http/inputs/email'
import { User } from 'app/models/user'

/** The name and address, which no other account may have. */
const UpdateProfile = (user: User) =>
    input({
        name: v.string().required().max(255),
        email: email().unique(User, 'email', { ignore: user }),
    }).authorize(authenticated)

const DeleteAccount = input({ password: v.password().required().min(1) }).authorize(authenticated)

export function edit(_request: HttpRequest) {
    return inertia.render('Settings/Profile')
}

/** Saves the name and address. A new address must be verified again, so a link to it is mailed. */
export async function update(request: HttpRequest) {
    const user = auth.userOrFail()
    const form = await request.validate(UpdateProfile(user))
    if (form.email === user.email) {
        await user.update({ name: form.name })
        return back().with('status', 'Your profile has been saved.')
    }
    await user.update({ name: form.name, email: form.email, emailVerifiedAt: null })
    await verification.send(user, emailVerification.update)
    return back().with('status', 'Your profile has been saved. Open the link we sent to your new address to verify it.')
}

/** Deletes the account, once its password is given, and signs out. */
export async function destroy(request: HttpRequest) {
    const user = auth.userOrFail()
    // @social-login
    // A user who signed up through a social login provider, and has set no password, has none to give.
    if (user.password !== null) await checkPassword(request, user)
    // @else
    // await checkPassword(request, user)
    // @end
    await auth.logout()
    await deleteOwnedTeams(user) // @teams
    await user.delete()
    return redirectRoute(welcome.show)
}

/** The password given to delete the account must be the user's. */
async function checkPassword(request: HttpRequest, user: User) {
    const form = await request.validate(DeleteAccount)
    if (!(await hash.check(form.password, user.password))) {
        throw ValidationError.withMessages({ password: 'The password is incorrect.' })
    }
}
