<script setup lang="ts">
import { Head, Link, usePage } from '@inertiajs/vue3'
import type { SharedProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import Logo from 'app/resources/js/components/Logo.vue'
import TeamSwitcher from 'app/resources/js/components/TeamSwitcher.vue' // @teams

/** The pages of a signed-in user: a bar at the top, the page below. */
defineProps<{ title: string }>()

const page = usePage<SharedProps>()
const link =
    'rounded-md px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white'
</script>

<template>
    <div class="min-h-dvh bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-white">
        <Head :title="title" />
        <header class="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <nav class="mx-auto flex max-w-5xl items-center gap-2 px-6 py-3">
                <Link :href="routes.dashboard.show()" class="me-4 flex items-center gap-2 font-semibold">
                    <Logo class="size-7 text-zinc-900 dark:text-white" />
                    {{ page.props.name }}
                </Link>
                <Link :href="routes.dashboard.show()" :class="link">Dashboard</Link>
                <Link :href="routes.settings.profile.edit()" :class="link">Settings</Link>
                <!-- @teams -->
                <div class="ms-auto">
                    <TeamSwitcher />
                </div>
                <span class="text-sm text-zinc-600 dark:text-zinc-400">{{ page.props.auth.user?.name }}</span>
                <!-- @else -->
                <!--
                <span class="ms-auto text-sm text-zinc-600 dark:text-zinc-400">{{ page.props.auth.user?.name }}</span>
                -->
                <!-- @end -->
                <Link :href="routes.auth.login.destroy()" as="button" :class="link">Sign out</Link>
            </nav>
        </header>
        <main class="mx-auto max-w-5xl px-6 py-8"><slot /></main>
    </div>
</template>
