import assert from 'node:assert/strict'
import { AuthManager, twoFactor } from 'mimarjs/auth'
import { users, withTwoFactor } from 'app/database/factories/user'
import { User } from 'app/models/user'
import { test } from 'app/tests/setup'

const password = (remember = false) => ({
    form: { email: 'ada@example.com', password: 'password', ...(remember ? { remember: 'on' } : {}) },
})

test('with two-factor authentication on, the password leads to the code, and the code signs in', async (app) => {
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    ;(await app.get('/dashboard')).assertRedirect('/login')
    ;(await app.post('/login', password())).assertRedirect('/two-factor-challenge')
    await app.assertGuest()
    ;(await app.get('/two-factor-challenge')).assertOk().assertInertia('Auth/TwoFactorChallenge')
    ;(await app.post('/two-factor-challenge', { form: { code: '000000' } })).assertInvalid({ code: 'The code is invalid.' })
    await app.assertGuest()
    ;(await app.post('/two-factor-challenge', { form: { code: twoFactor.code(ada.twoFactorSecret!) } })).assertRedirect('/dashboard')
    await app.assertAuthenticated(ada)
    // The sign-in is done: the challenge sends a signed-in user to the dashboard.
    ;(await app.get('/two-factor-challenge')).assertRedirect('/dashboard')
})

test('a code is good once: the same code cannot sign in again', async (app) => {
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    const code = twoFactor.code(ada.twoFactorSecret!)
    await app.post('/login', password())
    ;(await app.post('/two-factor-challenge', { form: { code } })).assertRedirect('/dashboard')
    await app.delete('/logout')
    await app.post('/login', password())
    ;(await app.post('/two-factor-challenge', { form: { code } })).assertInvalid({ code: 'The code is invalid.' })
    app.travel('30 seconds')
    ;(await app.post('/two-factor-challenge', { form: { code: twoFactor.code(ada.twoFactorSecret!) } })).assertRedirect('/dashboard')
})

test('a recovery code signs in once, and is used up', async (app) => {
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    const [first, ...rest] = ada.twoFactorRecoveryCodes!
    await app.post('/login', password())
    ;(await app.post('/two-factor-challenge', { form: { recoveryCode: 'wrong-code' } })).assertInvalid({
        recoveryCode: 'The recovery code is invalid.',
    })
    ;(await app.post('/two-factor-challenge', { form: { recoveryCode: first! } })).assertRedirect('/dashboard')
    await app.assertAuthenticated(ada)
    assert.deepEqual((await User.findOrFail(ada.id)).twoFactorRecoveryCodes, rest)
    await app.delete('/logout')
    await app.post('/login', password())
    ;(await app.post('/two-factor-challenge', { form: { recoveryCode: first! } })).assertInvalid({ recoveryCode: 'invalid' })
    await app.assertGuest()
})

test('five wrong codes a minute, then a wait, even for the right one', async (app) => {
    app.freezeTime(Temporal.Instant.from('2026-06-01T12:00:00Z'))
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    await app.post('/login', password())
    for (let i = 0; i < 5; i++) (await app.post('/two-factor-challenge', { form: { code: '000000' } })).assertInvalid({ code: 'invalid' })
    const blocked = await app.post('/two-factor-challenge', { form: { code: twoFactor.code(ada.twoFactorSecret!) } })
    blocked.assertInvalid({ code: 'Too many attempts. Try again in 12 seconds.' })
    app.travel('12 seconds')
    ;(await app.post('/two-factor-challenge', { form: { code: twoFactor.code(ada.twoFactorSecret!) } })).assertRedirect('/dashboard')
})

test('“remember me” given with the password is kept through the challenge', async (app) => {
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    const cookie = app.resolve(AuthManager).rememberCookie
    await app.post('/login', password(true))
    const response = await app.post('/two-factor-challenge', { form: { code: twoFactor.code(ada.twoFactorSecret!) } })
    response.assertRedirect('/dashboard').assertCookie(cookie)
})

test('without a password given first, the challenge goes back to the login page', async (app) => {
    ;(await app.get('/two-factor-challenge')).assertRedirect('/login')
    ;(await app.post('/two-factor-challenge', { form: { code: '123456' } })).assertRedirect('/login')
})

test('without two-factor authentication on, or only half set up, the password signs in', async (app) => {
    await app.create(users, { email: 'ada@example.com' })
    ;(await app.post('/login', password())).assertRedirect('/dashboard')
    await app.delete('/logout')
    await User.query().where('email', 'ada@example.com').update({ twoFactorSecret: twoFactor.generateSecret() })
    ;(await app.post('/login', password())).assertRedirect('/dashboard')
})
