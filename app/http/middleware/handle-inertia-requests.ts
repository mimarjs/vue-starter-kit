import { config } from 'mimarjs'
import { auth } from 'mimarjs/auth'
import { inertia } from 'mimarjs/inertia'
import { flash } from 'mimarjs/session'
import { currentTeam, teamsOf } from 'app/actions/teams' // @teams
import rootView from 'app/resources/views/app.ts'

export const HandleInertiaRequests = inertia.middleware({
    rootView,
    errorPage: 'Error',

    // Props every page gets.
    share: () => ({
        name: config().app.name,
        // @social-login
        auth: {
            user: auth.user(),
            // False for a user who signed up through a social login provider and has set no password.
            hasPassword: (auth.user()?.password ?? null) !== null,
        },
        // @else
        // auth: { user: auth.user() },
        // @end
        flash: { status: flash.get<string>('status') ?? null },
        // @teams
        // The team the user works in, and the others they can switch to, for the menu in the header.
        teams: async () => {
            const user = auth.user()
            if (user === null) return null
            const current = await currentTeam(user)
            return { current: { id: current.id, name: current.name }, all: await teamsOf(user) }
        },
        // @end
    }),
})
