// Making a new user. Every way of signing up comes here, so what a new user starts with is decided in one place.
import type { Password } from 'mimarjs/hash'
import { createPersonalTeam } from 'app/actions/teams' // @teams
import { User } from 'app/models/user'

export interface NewUser {
    name: string
    email: string
    // @social-login
    /** Null for a user who signs up through a social login provider, until they set one. */
    password: Password | null
    /** When the provider verified the address. */
    emailVerifiedAt?: Temporal.Instant | null
    // @else
    // password: Password
    // @end
}

/** Makes the user. */
export async function createUser(values: NewUser): Promise<User> {
    const user = await User.create(values)
    await createPersonalTeam(user) // @teams
    return user
}
