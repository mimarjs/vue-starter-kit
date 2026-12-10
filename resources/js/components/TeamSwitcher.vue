<script setup lang="ts">
import { router, usePage } from '@inertiajs/vue3'
import type { SharedProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'

/** The team the user works in, and a menu to switch to another of theirs. */
const page = usePage<SharedProps>()

const switchTo = (event: Event) =>
    router.put(routes.currentTeam.update.url(), { team: Number((event.target as HTMLSelectElement).value) }, { preserveScroll: true })
</script>

<template>
    <select
        v-if="page.props.teams !== null"
        aria-label="Team"
        :value="page.props.teams.current.id"
        class="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        @change="switchTo"
    >
        <option v-for="team in page.props.teams.all" :key="team.id" :value="team.id">{{ team.name }}</option>
    </select>
</template>
