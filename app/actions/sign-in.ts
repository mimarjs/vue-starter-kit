// Signing in, once the user has proved who they are.
import { auth } from 'mimarjs/auth'
import { redirectRoute } from 'mimarjs/routing' // @two-factor
import { session } from 'mimarjs/session' // @two-factor
import * as twoFactorChallenge from 'app/http/handlers/auth/two-factor-challenge' // @two-factor
import * as dashboard from 'app/http/handlers/dashboard'
import type { User } from 'app/models/user'

/** Signs the user in, and goes to the page they were sent to sign in from, or the dashboard. */
export async function signIn(user: User, options: { remember: boolean }) {
    // @two-factor
    // With two-factor authentication on, a code from the app comes first.
    if (user.twoFactorConfirmedAt !== null) {
        session.put(twoFactorChallenge.pendingLogin, { id: user.id, remember: options.remember })
        return redirectRoute(twoFactorChallenge.create)
    }
    // @end
    await auth.login(user, options)
    return auth.redirectIntended(dashboard.show)
}
