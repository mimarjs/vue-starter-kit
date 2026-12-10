import { config, now } from 'mimarjs'
import type { HttpRequest } from 'mimarjs/http'
import { redirectRoute } from 'mimarjs/routing'
import { AccessDeniedError, type SocialUser, socialite } from 'mimarjs/socialite'
import { createUser } from 'app/actions/create-user'
import { signIn } from 'app/actions/sign-in'
import { SocialAccount } from 'app/models/social-account'
import { User } from 'app/models/user'
import * as login from './login.ts'

/** The providers' names on the buttons. */
const labels: Readonly<Record<string, string>> = {
    github: 'GitHub',
    google: 'Google',
    microsoft: 'Microsoft',
    facebook: 'Facebook',
    x: 'X',
    'linkedin-openid': 'LinkedIn',
    gitlab: 'GitLab',
    bitbucket: 'Bitbucket',
    'slack-openid': 'Slack',
}

/** The providers with a client ID in .env (config/services.ts), for the buttons on the sign-in and registration pages. */
export function providers(): { name: string; label: string }[] {
    return Object.entries(config().services)
        .filter(([, client]) => Boolean(client.clientId))
        .map(([name]) => ({ name, label: labels[name] ?? name }))
}

/** Sends the browser to the provider, which sends it back to store(). */
export function create(request: HttpRequest<{ provider: string }>) {
    return socialite.driver(request.param('provider')).redirect()
}

/**
 * Where the provider sends the user back. An account seen before signs its user in. A new one is linked to the user
 * with its address when both the provider and this application have verified it, or makes a new user when no user has
 * it. Anything else is refused, as the address may not be the user's own.
 */
export async function store(request: HttpRequest<{ provider: string }>) {
    const provider = request.param('provider')
    let account: SocialUser
    try {
        account = await socialite.driver(provider).user()
    } catch (error) {
        if (error instanceof AccessDeniedError) return redirectRoute(login.create).with('status', 'The sign-in was cancelled.')
        throw error
    }
    const linked = await SocialAccount.query().with('user').where('provider', provider).where('providerId', account.id).first()
    if (linked !== null) return signIn(linked.user, { remember: false })

    const email = account.verifiedEmail()?.toLowerCase() ?? null
    if (email === null) {
        return refuse(
            `Your ${labels[provider] ?? provider} account has no verified email address. Sign up with your email address instead.`,
        )
    }
    const existing = await User.query().where('email', email).first()
    if (existing !== null && !existing.hasVerifiedEmail())
        return refuse('An account already has this email address. Sign in with its password.')
    const user =
        existing ?? (await createUser({ name: account.name ?? account.nickname ?? email, email, password: null, emailVerifiedAt: now() }))
    await SocialAccount.create({ userId: user.id, provider, providerId: account.id })
    return signIn(user, { remember: false })
}

function refuse(message: string) {
    return redirectRoute(login.create).withErrors({ email: message })
}
