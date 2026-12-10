// The server's entry point, for INERTIA_SSR=true: Inertia's createServer() around Vue's renderer. The mimar() Vite
// plugin makes createServer() hand back the render function instead of starting a server of its own.
import { createInertiaApp } from '@inertiajs/vue3'
import createServer from '@inertiajs/vue3/server'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { page, title } from 'app/resources/js/pages.ts'

export default createServer((initial) =>
    createInertiaApp({
        page: initial,
        title,
        render: renderToString,
        resolve: page,
        setup: ({ App, props, plugin }) => createSSRApp({ render: () => h(App, props) }).use(plugin),
    }),
)
