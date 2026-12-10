// The application: how users sign in, its routes, its middleware and its providers. Everything else is found by
// convention, and the framework's own settings come from .env.
import { Application } from 'mimarjs'
import * as confirmation from 'app/http/handlers/auth/confirm-password' // @two-factor
import * as login from 'app/http/handlers/auth/login'
import * as verification from 'app/http/handlers/auth/verification'
import * as dashboard from 'app/http/handlers/dashboard'
import { HandleInertiaRequests } from 'app/http/middleware/handle-inertia-requests'
import { User } from 'app/models/user'
import { AppServiceProvider } from 'app/providers/app-service-provider'
import web from 'app/routes/web'

export const app = Application.configure({ basePath: `${import.meta.dirname}/..` })
    .withAuth((auth) => {
        auth.session(User)
        // Where authenticate() sends a guest, guest() a signed-in user, and verified() an unverified one.
        // @two-factor
        // And where confirmPassword() asks for the password again.
        auth.pages({
            login: login.create,
            home: dashboard.show,
            verificationNotice: verification.show,
            confirmPassword: confirmation.create,
        })
        // @else
        // auth.pages({ login: login.create, home: dashboard.show, verificationNotice: verification.show })
        // @end
    })
    .withRouting((routing) => {
        routing.web(web).health('/up')
    })
    .withMiddleware((middleware) => {
        middleware.web.append(HandleInertiaRequests)
    })
    .withProviders([AppServiceProvider])
    .create()

declare module 'mimarjs' {
    interface Register {
        // auth.user() is a User everywhere.
        user: User
        // Every page's props include what HandleInertiaRequests shares.
        inertia: typeof HandleInertiaRequests
    }
}
