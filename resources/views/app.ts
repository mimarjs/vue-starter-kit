// The HTML document of a first visit: the page's head tags, the assets, and the page itself.
import type { RootView } from 'mimarjs/inertia'
import { type Html, html } from 'mimarjs/view'
import { vite } from 'mimarjs/vite'

export default function app({ head, body }: RootView): Html {
    return html`<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        ${head}
        ${vite('resources/css/app.css', 'resources/js/app.ts')}
    </head>
    <body class="antialiased">
        ${body}
    </body>
</html>
`
}
