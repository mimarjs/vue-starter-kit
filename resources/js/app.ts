// The browser's entry point: Inertia's client, with the pages in resources/js/pages.
import { createInertiaApp } from '@inertiajs/vue3'
import { createApp, createSSRApp, h } from 'vue'
import { page, title } from 'app/resources/js/pages.ts'

void createInertiaApp({
    title,
    resolve: page,
    setup({ el, App, props, plugin }) {
        // A page rendered on the server is hydrated: Vue takes over its markup instead of rendering it again.
        const create = el.hasAttribute('data-server-rendered') ? createSSRApp : createApp
        create({ render: () => h(App, props) })
            .use(plugin)
            .mount(el)
    },
    progress: { color: '#71717a' },
})
