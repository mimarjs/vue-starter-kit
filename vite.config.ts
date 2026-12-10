import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import laravel from 'laravel-vite-plugin'
import mimar from 'mimarjs/vite'
import { defineConfig } from 'vite'

export default defineConfig({
    plugins: [
        laravel({ input: ['resources/css/app.css', 'resources/js/app.ts'], ssr: 'resources/js/ssr.ts' }),
        mimar(),
        // Asset URLs in templates stay as written, for Vite to resolve, instead of being made relative to the page.
        vue({ template: { transformAssetUrls: { base: null, includeAbsolute: false } } }),
        tailwindcss(),
    ],
})
