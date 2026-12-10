<script setup lang="ts">
import { usePage } from '@inertiajs/vue3'
import { routes } from 'app/generated/routes'

/** “Continue with …” for each social login provider set up in .env, above the form. */
const page = usePage<{ providers: { name: string; label: string }[] }>()
</script>

<template>
    <div v-if="page.props.providers.length > 0" class="mb-5 grid gap-3">
        <a
            v-for="provider in page.props.providers"
            :key="provider.name"
            :href="routes.auth.socialLogin.create.url({ provider: provider.name })"
            class="inline-flex items-center justify-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
        >
            Continue with {{ provider.label }}
        </a>
        <div class="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span class="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            or
            <span class="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
        </div>
    </div>
</template>
