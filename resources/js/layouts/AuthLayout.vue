<script setup lang="ts">
import { Head, Link, usePage } from '@inertiajs/vue3'
import type { SharedProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import Logo from 'app/resources/js/components/Logo.vue'

/** The pages for signing up and in: a card in the middle of the page, and below it the `footer` slot. */
defineProps<{ title: string; description: string }>()

const page = usePage<SharedProps>()
</script>

<template>
    <div class="flex min-h-dvh flex-col items-center justify-center gap-6 bg-zinc-50 p-6 text-zinc-900 dark:bg-zinc-950 dark:text-white">
        <Head :title="title" />
        <Link :href="routes.welcome.show()" class="flex items-center gap-2 font-semibold">
            <Logo class="size-8 text-zinc-900 dark:text-white" />
            {{ page.props.name }}
        </Link>
        <main class="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-8 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div class="mb-6 text-center">
                <h1 class="text-xl font-semibold">{{ title }}</h1>
                <p class="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{{ description }}</p>
            </div>
            <slot />
        </main>
        <p v-if="$slots.footer" class="text-sm text-zinc-600 dark:text-zinc-400"><slot name="footer" /></p>
    </div>
</template>
