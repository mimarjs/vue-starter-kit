import assert from 'node:assert/strict'
import { twoFactor } from 'mimarjs/auth'
import { db } from 'mimarjs/db'
import { users, withTwoFactor } from 'app/database/factories/user'
import { User } from 'app/models/user'
import { test } from 'app/tests/setup'
import { signIn } from 'app/tests/support'

test('the page asks for the password first, then goes on to it', async (app) => {
    ;(await app.get('/settings/two-factor')).assertRedirect('/login')
    await app.create(users, { email: 'ada@example.com' })
    await signIn(app, 'ada@example.com')
    ;(await app.get('/settings/two-factor')).assertRedirect('/confirm-password')
    ;(await app.get('/confirm-password')).assertOk().assertInertia('Auth/ConfirmPassword')
    ;(await app.post('/confirm-password', { form: { password: 'wrong-password' } })).assertInvalid({
        password: 'The provided password is incorrect.',
    })
    ;(await app.post('/confirm-password', { form: { password: 'password' } })).assertRedirect('/settings/two-factor')
    ;(await app.get('/settings/two-factor'))
        .assertOk()
        .assertInertia('Settings/TwoFactor', (page) => page.where('enabled', false).where('setup', null).missing('recoveryCodes'))
})

test('turning it on: a QR code and key, then a code from the app confirms it', async (app) => {
    await app.create(users, { email: 'ada@example.com' })
    await signIn(app, 'ada@example.com')
    await app.post('/confirm-password', { form: { password: 'password' } })
    ;(await app.from('/settings/two-factor').post('/settings/two-factor')).assertRedirect('/settings/two-factor')
    const page = (await app.get('/settings/two-factor')).assertInertia('Settings/TwoFactor', (page) => page.where('enabled', false))
    const key = page.inertiaPage().props.setup as { qrCode: string; key: string }
    assert.match(key.qrCode, /^<svg /)
    assert.match(key.key, /^[A-Z2-7]{32}$/)
    // Not on until confirmed: the password alone still signs in.
    let ada = await User.query().where('email', 'ada@example.com').firstOrFail()
    assert.equal(ada.twoFactorConfirmedAt, null)

    ;(await app.put('/settings/two-factor', { form: { code: '000000' } })).assertInvalid({ code: 'The code is invalid.' })
    const confirmed = await app.from('/settings/two-factor').put('/settings/two-factor', { form: { code: twoFactor.code(key.key) } })
    confirmed
        .assertRedirect('/settings/two-factor')
        .assertFlash('status', 'Two-factor authentication is on. Keep your recovery codes somewhere safe.')
    ada = await User.findOrFail(ada.id)
    assert.notEqual(ada.twoFactorConfirmedAt, null)
    const shown = await app.get('/settings/two-factor')
    shown.assertInertia('Settings/TwoFactor', (page) => page.where('enabled', true).where('setup', null).missing('recoveryCodes'))
    ;(await shown.inertiaReload({ only: ['recoveryCodes'] })).assertInertia('Settings/TwoFactor', (page) =>
        page.where('recoveryCodes', ada.twoFactorRecoveryCodes),
    )
})

test('new recovery codes replace the old ones; turning it off clears everything', async (app) => {
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    const client = app.actingAs(ada)
    await client.post('/confirm-password', { form: { password: 'password' } })
    const before = ada.twoFactorRecoveryCodes!
    ;(await client.from('/settings/two-factor').post('/settings/two-factor/recovery-codes')).assertRedirect('/settings/two-factor')
    const after = (await User.findOrFail(ada.id)).twoFactorRecoveryCodes!
    assert.equal(after.length, 8)
    assert.ok(after.every((code) => !before.includes(code)))

    const off = await client.from('/settings/two-factor').delete('/settings/two-factor')
    off.assertRedirect('/settings/two-factor').assertFlash('status', 'Two-factor authentication is off.')
    const saved = await User.findOrFail(ada.id)
    assert.deepEqual([saved.twoFactorSecret, saved.twoFactorRecoveryCodes, saved.twoFactorConfirmedAt], [null, null, null])
})

test('each change asks for the password again once it was given more than three hours ago', async (app) => {
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    const client = app.actingAs(ada)
    await client.post('/confirm-password', { form: { password: 'password' } })
    // Two steps, so the session (two hours idle) lives on.
    app.travel('100 minutes')
    ;(await client.get('/settings/two-factor')).assertOk()
    app.travel('79 minutes')
    ;(await client.from('/settings/two-factor').post('/settings/two-factor/recovery-codes')).assertRedirect('/settings/two-factor')
    app.travel('1 minute')
    ;(await client.delete('/settings/two-factor')).assertRedirect('/confirm-password')
    assert.notEqual((await User.findOrFail(ada.id)).twoFactorConfirmedAt, null)
})

test('the secret and the recovery codes are encrypted in the table, and never sent to the page', async (app) => {
    const ada = await app.create(withTwoFactor, { email: 'ada@example.com' })
    const row = await db.table('users').where('id', ada.id).first()
    assert.ok(row !== null && row !== undefined && !String(row.two_factor_secret).includes(ada.twoFactorSecret!))
    assert.ok(!String(row.two_factor_recovery_codes).includes(ada.twoFactorRecoveryCodes![0]!))
    ;(await app.actingAs(ada).get('/dashboard')).assertInertia('Dashboard', (page) =>
        page.missing('auth.user.twoFactorSecret').missing('auth.user.twoFactorRecoveryCodes'),
    )
})
