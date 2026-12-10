import assert from 'node:assert/strict'
import { twoFactor } from 'mimarjs/auth' // @two-factor
import { AccessDeniedError, type FakeSocialUser, socialite } from 'mimarjs/socialite'
import { unverified, users } from 'app/database/factories/user'
import { withTwoFactor } from 'app/database/factories/user' // @two-factor
import { SocialAccount } from 'app/models/social-account'
import { Team } from 'app/models/team' // @teams
import { User } from 'app/models/user'
import { test } from 'app/tests/setup'
import { browser, signIn } from 'app/tests/support'

/** Ada's GitHub account, as GitHub describes it after she approves the sign-in. */
function github(values: Partial<FakeSocialUser> = {}) {
    socialite.fake('github', {
        id: '583231',
        name: 'Ada Lovelace',
        nickname: 'ada',
        email: 'ada@example.com',
        emailVerified: true,
        ...values,
    })
}

test('the sign-in and registration pages show a button for each provider set up', async (app) => {
    const github = [{ name: 'github', label: 'GitHub' }]
    ;(await app.get('/login')).assertInertia('Auth/Login', (page) => page.where('providers', github))
    ;(await app.get('/register')).assertInertia('Auth/Register', (page) => page.where('providers', github))
})

test('a new account makes a verified user without a password, and the same account signs them in again', async (app) => {
    github()
    ;(await app.get('/auth/github/redirect')).assertRedirect('https://socialite.fake/github/authorize')
    ;(await app.get('/auth/github/callback')).assertRedirect('/dashboard')
    const ada = await User.query().where('email', 'ada@example.com').firstOrFail()
    await app.assertAuthenticated(ada)
    assert.deepEqual([ada.name, ada.password, ada.hasVerifiedEmail()], ['Ada Lovelace', null, true])
    await app.assertDatabaseHas('social_accounts', { user_id: ada.id, provider: 'github', provider_id: '583231' })

    await app.delete('/logout')
    github({ email: 'another@example.com' })
    ;(await app.get('/auth/github/callback')).assertRedirect('/dashboard')
    await app.assertAuthenticated(ada)
    assert.equal(await User.query().count(), 1)
})

test('a new account whose verified address is a verified user’s is linked to that user', async (app) => {
    const ada = await app.create(users, { email: 'ada@example.com' })
    github({ email: 'Ada@Example.com' })
    ;(await app.get('/auth/github/callback')).assertRedirect('/dashboard')
    await app.assertAuthenticated(ada)
    await app.assertDatabaseHas('social_accounts', { user_id: ada.id, provider: 'github', provider_id: '583231' })
    assert.equal(await User.query().count(), 1)
})

test('an address the provider did not verify, or that an unverified user has, is refused', async (app) => {
    github({ emailVerified: false })
    const unverifiedThere = await app.get('/auth/github/callback')
    unverifiedThere.assertRedirect('/login').assertInvalid({
        email: 'Your GitHub account has no verified email address. Sign up with your email address instead.',
    })
    await app.assertGuest()

    // Someone may have signed up with Ada's address before she did: only its password signs in to that account.
    await app.create(unverified, { email: 'ada@example.com' })
    github()
    const unverifiedHere = await app.get('/auth/github/callback')
    unverifiedHere
        .assertRedirect('/login')
        .assertInvalid({ email: 'An account already has this email address. Sign in with its password.' })
    await app.assertGuest()
    assert.equal(await SocialAccount.query().count(), 0)
})

test('a cancelled sign-in goes back to the login page; a provider that is not set up is not found', async (app) => {
    socialite.fake('github', new AccessDeniedError('github'))
    ;(await app.get('/auth/github/callback')).assertRedirect('/login').assertFlash('status', 'The sign-in was cancelled.')
    await app.assertGuest()
    ;(await app.get('/auth/google/redirect')).assertNotFound()
    ;(await app.get('/auth/nowhere/redirect')).assertNotFound()
})

test('a user without a password sets one, then signs in with it too', async (app) => {
    github()
    await app.get('/auth/github/callback')
    ;(await app.get('/settings/password')).assertOk().assertInertia('Settings/SetPassword')
    const form = { password: 'a-new-password', passwordConfirmation: 'a-new-password' }
    const set = await app.from('/settings/password').put('/settings/password', { form })
    set.assertRedirect('/settings/password').assertFlash('status', 'Your password has been set. You can sign in with it too.')
    ;(await app.get('/settings/password')).assertInertia('Settings/Password')
    await signIn(browser(app), 'ada@example.com', 'a-new-password')
})

test('a user without a password deletes the account without one', async (app) => {
    github()
    await app.get('/auth/github/callback')
    ;(await app.get('/settings/profile')).assertInertia('Settings/Profile', (page) => page.where('auth.hasPassword', false))
    ;(await app.delete('/settings/profile')).assertRedirect('/')
    await app.assertGuest()
    assert.equal(await User.query().count(), 0)
    assert.equal(await SocialAccount.query().count(), 0)
    // A user with a password still gives it.
    const grace = await app.create(users)
    ;(await app.actingAs(grace).get('/settings/profile')).assertInertia('Settings/Profile', (page) => page.where('auth.hasPassword', true))
    ;(await app.actingAs(grace).delete('/settings/profile')).assertInvalid({ password: 'required' })
})
// @two-factor

test('with two-factor authentication on, a social sign-in asks for the code too', async (app) => {
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    github()
    ;(await app.get('/auth/github/callback')).assertRedirect('/two-factor-challenge')
    await app.assertGuest()
    ;(await app.post('/two-factor-challenge', { form: { code: twoFactor.code(ada.twoFactorSecret!) } })).assertRedirect('/dashboard')
    await app.assertAuthenticated(ada)
})
// @end
// @teams

test('a new account gets a personal team, as signing up does', async (app) => {
    github()
    await app.get('/auth/github/callback')
    const ada = await User.query().where('email', 'ada@example.com').firstOrFail()
    assert.equal((await Team.findOrFail(ada.currentTeamId!)).name, 'Ada’s Team')
})
// @end
