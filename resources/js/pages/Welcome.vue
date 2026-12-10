<script setup lang="ts">
import { Head, Link, usePage } from '@inertiajs/vue3'
import type { SharedProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import Logo from 'app/resources/js/components/Logo.vue'

const steps = [
    {
        title: 'Read the guides',
        text: 'They come with the framework: npx mimar docs lists them, and node_modules/mimarjs/docs holds them.',
    },
    { title: 'Add a page', text: 'A handler in app/http/handlers, a line in routes/web.ts, and a component in resources/js/pages.' },
    { title: 'Run the checks', text: 'npm run check type-checks and lints the application; npm test runs its tests.' },
]

const page = usePage<SharedProps>()
const button = 'rounded-md px-4 py-2 text-sm font-medium'
const primary = 'bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200'
</script>

<template>
    <div class="flex min-h-dvh flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-white">
        <Head title="Welcome" />
        <header class="mx-auto flex w-full max-w-5xl items-center gap-2 px-6 py-4">
            <Logo class="size-8" />
            <span class="font-semibold">{{ page.props.name }}</span>
            <nav class="ms-auto flex gap-2">
                <template v-if="page.props.auth.user === null">
                    <Link :href="routes.auth.login.create()" :class="`${button} hover:bg-zinc-200 dark:hover:bg-zinc-800`">Sign in</Link>
                    <Link :href="routes.auth.register.create()" :class="`${button} ${primary}`">Create an account</Link>
                </template>
                <Link v-else :href="routes.dashboard.show()" :class="`${button} ${primary}`">Dashboard</Link>
            </nav>
        </header>
        <main class="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 px-6 py-12">
            <div class="max-w-2xl">
                <h1 class="text-4xl font-semibold tracking-tight">Your application is running.</h1>
                <p class="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
                    Edit <code class="font-mono text-base">resources/js/pages/Welcome.vue</code> and this page changes as you save.
                </p>
            </div>
            <ol class="grid gap-4 sm:grid-cols-3">
                <li
                    v-for="(step, index) in steps"
                    :key="step.title"
                    class="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <span class="text-sm text-zinc-500">{{ index + 1 }}</span>
                    <h2 class="mt-1 font-medium">{{ step.title }}</h2>
                    <p class="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{{ step.text }}</p>
                </li>
            </ol>
        </main>
    </div>
</template>
