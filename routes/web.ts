import { authenticate, guest, verified } from 'mimarjs/auth'
import { confirmPassword } from 'mimarjs/auth' // @two-factor
import { throttle } from 'mimarjs/http'
import { validateSignature } from 'mimarjs/http' // @teams
import type { Router } from 'mimarjs/routing'
import * as confirmation from 'app/http/handlers/auth/confirm-password' // @two-factor
import * as login from 'app/http/handlers/auth/login'
import * as password from 'app/http/handlers/auth/password'
import * as register from 'app/http/handlers/auth/register'
import * as socialLogin from 'app/http/handlers/auth/social-login' // @social-login
import * as twoFactorChallenge from 'app/http/handlers/auth/two-factor-challenge' // @two-factor
import * as verification from 'app/http/handlers/auth/verification'
import * as currentTeam from 'app/http/handlers/current-team' // @teams
import * as dashboard from 'app/http/handlers/dashboard'
import * as passwordSettings from 'app/http/handlers/settings/password'
import * as profile from 'app/http/handlers/settings/profile'
import * as teamInvitations from 'app/http/handlers/settings/team-invitations' // @teams
import * as teamMembers from 'app/http/handlers/settings/team-members' // @teams
import * as teams from 'app/http/handlers/settings/teams' // @teams
import * as twoFactor from 'app/http/handlers/settings/two-factor' // @two-factor
import * as welcome from 'app/http/handlers/welcome'

export default (route: Router) => {
    route.get('/', welcome.show)

    // Signing up and in: for guests. A signed-in user is sent to the dashboard.
    route.group({ middleware: [guest()] }, (route) => {
        route.get('/register', register.create)
        route.post('/register', register.store)
        route.get('/login', login.create)
        route.post('/login', login.store)
        route.get('/forgot-password', password.create)
        route.post('/forgot-password', password.store).middleware(throttle({ perMinute: 6 }))
        route.get('/reset-password/{token}', password.edit)
        route.put('/reset-password', password.update)
        // @social-login
        route.get('/auth/{provider}/redirect', socialLogin.create)
        route.get('/auth/{provider}/callback', socialLogin.store)
        // @end
        // @two-factor
        route.get('/two-factor-challenge', twoFactorChallenge.create)
        route.post('/two-factor-challenge', twoFactorChallenge.store)
        // @end
    })

    route.group({ middleware: [authenticate()] }, (route) => {
        route.delete('/logout', login.destroy)
        route.get('/verify-email', verification.show)
        route.post('/verify-email', verification.store).middleware(throttle({ perMinute: 6 }))
        route.get('/verify-email/{id}/{hash}', verification.update).middleware(throttle({ perMinute: 6 }))

        // An unverified user can still correct a mistyped address.
        route.get('/settings/profile', profile.edit)
        route.patch('/settings/profile', profile.update)
        route.delete('/settings/profile', profile.destroy)
        route.get('/settings/password', passwordSettings.edit)
        route.put('/settings/password', passwordSettings.update).middleware(throttle({ perMinute: 6 }))
        // @two-factor

        // Asked again for the password when it was last given more than AUTH_PASSWORD_TIMEOUT ago.
        route.get('/confirm-password', confirmation.create)
        route.post('/confirm-password', confirmation.store).middleware(throttle({ perMinute: 6 }))
        route.group({ middleware: [confirmPassword()] }, (route) => {
            route.get('/settings/two-factor', twoFactor.edit)
            route.post('/settings/two-factor', twoFactor.store)
            route.put('/settings/two-factor', twoFactor.update).middleware(throttle({ perMinute: 6 }))
            route.post('/settings/two-factor/recovery-codes', twoFactor.regenerate)
            route.delete('/settings/two-factor', twoFactor.destroy)
        })
        // @end

        // The rest of the application: for users whose address is verified.
        route.group({ middleware: [verified()] }, (route) => {
            route.get('/dashboard', dashboard.show)
            // @teams

            route.put('/current-team', currentTeam.update)
            route.get('/settings/teams', teams.index)
            route.post('/settings/teams', teams.store)
            route.get('/settings/teams/{team}', teams.show)
            route.patch('/settings/teams/{team}', teams.update)
            route.delete('/settings/teams/{team}', teams.destroy)
            route.patch('/settings/teams/{team}/members/{user}', teamMembers.update)
            route.delete('/settings/teams/{team}/members/{user}', teamMembers.destroy)
            route.post('/settings/teams/{team}/invitations', teamInvitations.store).middleware(throttle({ perMinute: 6 }))
            route.delete('/settings/teams/{team}/invitations/{invitation}', teamInvitations.destroy)
            // The link in an invitation's mail, signed so that it cannot be guessed.
            route.get('/team-invitations/{invitation}', teamInvitations.accept).middleware(validateSignature())
            // @end
        })
    })
}
