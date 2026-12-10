<script setup lang="ts">
import type { PageProps } from 'mimarjs/client'
import type { show } from 'app/http/handlers/dashboard'
import Status from 'app/resources/js/components/Status.vue'
import AppLayout from 'app/resources/js/layouts/AppLayout.vue'

type Props = PageProps<typeof show>
const { auth, flash } = defineProps<{ auth: Props['auth']; flash: Props['flash'] }>()
</script>

<template>
    <AppLayout title="Dashboard">
        <h1 class="text-2xl font-semibold">Dashboard</h1>
        <div v-if="flash.status !== null" class="mt-6">
            <Status>{{ flash.status }}</Status>
        </div>
        <div class="mt-6 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <p>
                You are signed in as <strong>{{ auth.user?.name }}</strong>.
            </p>
            <p class="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                This page is <code class="font-mono">resources/js/pages/Dashboard.vue</code>, rendered by
                <code class="font-mono">app/http/handlers/dashboard.ts</code>.
            </p>
        </div>
    </AppLayout>
</template>
