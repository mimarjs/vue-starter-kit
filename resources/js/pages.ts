// The page components, by the name a handler renders: inertia.render('Auth/Login') is pages/Auth/Login.vue.
import type { DefineComponent } from 'vue'

const pages = import.meta.glob<{ default: DefineComponent }>('./pages/**/*.vue', { eager: true })

export function page(name: string): { default: DefineComponent } {
    const found = pages[`./pages/${name}.vue`]
    if (found === undefined) throw new Error(`There is no page ${name}: add resources/js/pages/${name}.vue.`)
    return found
}

const appName = import.meta.env.VITE_APP_NAME || 'Mimar'

/** The document's title: the page's own, then the application's name. */
export function title(pageTitle: string): string {
    return pageTitle ? `${pageTitle} · ${appName}` : appName
}
