import { config, now } from 'mimarjs'
import { auth, twoFactor } from 'mimarjs/auth'
import { back, type HttpRequest } from 'mimarjs/http'
import { inertia } from 'mimarjs/inertia'
import { authenticated, input, v, ValidationError } from 'mimarjs/validation'
import type { User } from 'app/models/user'

const ConfirmSetup = input({ code: v.string().required().max(16) }).authorize(authenticated)

/** The QR code and the key that the authenticator app reads while the user sets it up. */
function setup(user: User) {
    const key = user.twoFactorSecret!
    return { qrCode: twoFactor.qrCode(twoFactor.url({ issuer: config().app.name, account: user.email, secret: key })), key }
}

/** On or off; while it is being set up, the QR code and key for the app. */
export function edit(_request: HttpRequest) {
    const user = auth.userOrFail()
    const enabled = user.twoFactorConfirmedAt !== null
    return inertia.render('Settings/TwoFactor', {
        enabled,
        setup: !enabled && user.twoFactorSecret !== null ? setup(user) : null,
        // Sent only when the page asks for them: router.reload({ only: ['recoveryCodes'] }).
        recoveryCodes: inertia.optional(() => (enabled ? (user.twoFactorRecoveryCodes ?? []) : [])),
    })
}

/** Starts the setup with a new secret. Two-factor authentication is on once a code from the app confirms it. */
export async function store(_request: HttpRequest) {
    const user = auth.userOrFail()
    if (user.twoFactorConfirmedAt === null) {
        await user.update({ twoFactorSecret: twoFactor.generateSecret(), twoFactorRecoveryCodes: twoFactor.recoveryCodes() })
    }
    return back()
}

/** Confirms the setup with a code from the app: from now on, signing in asks for one. */
export async function update(request: HttpRequest) {
    const form = await request.validate(ConfirmSetup)
    const user = auth.userOrFail()
    if (user.twoFactorSecret === null || user.twoFactorConfirmedAt !== null) return back()
    if (!(await twoFactor.verify(user.twoFactorSecret, form.code))) {
        throw ValidationError.withMessages({ code: 'The code is invalid.' })
    }
    await user.update({ twoFactorConfirmedAt: now() })
    return back().with('status', 'Two-factor authentication is on. Keep your recovery codes somewhere safe.')
}

/** New recovery codes; the old ones stop working. */
export async function regenerate(_request: HttpRequest) {
    const user = auth.userOrFail()
    if (user.twoFactorConfirmedAt !== null) await user.update({ twoFactorRecoveryCodes: twoFactor.recoveryCodes() })
    return back().with('status', 'You have new recovery codes. The old ones no longer work.')
}

/** Turns it off, or cancels the setup. */
export async function destroy(_request: HttpRequest) {
    const user = auth.userOrFail()
    const was = user.twoFactorConfirmedAt !== null
    await user.update({ twoFactorSecret: null, twoFactorRecoveryCodes: null, twoFactorConfirmedAt: null })
    return was ? back().with('status', 'Two-factor authentication is off.') : back()
}
