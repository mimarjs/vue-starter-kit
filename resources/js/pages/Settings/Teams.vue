<script setup lang="ts">
import { Form, Link } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { index } from 'app/http/handlers/settings/teams'
import Button from 'app/resources/js/components/Button.vue'
import Section from 'app/resources/js/components/Section.vue'
import Status from 'app/resources/js/components/Status.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import SettingsLayout from 'app/resources/js/layouts/SettingsLayout.vue'

type Props = PageProps<typeof index>
const { teams, flash } = defineProps<{ teams: Props['teams']; flash: Props['flash'] }>()

const roleNames = { owner: 'Owner', admin: 'Admin', member: 'Member' }
</script>

<template>
    <SettingsLayout title="Teams">
        <Section title="Your teams" description="The teams you are on. Switch between them in the menu at the top.">
            <div class="grid gap-5">
                <Status v-if="flash.status !== null">{{ flash.status }}</Status>
                <ul class="divide-y divide-zinc-200 dark:divide-zinc-800">
                    <li v-for="team in teams!.all" :key="team.id" class="flex items-center justify-between gap-4 py-3">
                        <Link :href="routes.settings.teams.show({ team: team.id })" class="font-medium underline-offset-4 hover:underline">
                            {{ team.name }}
                        </Link>
                        <span class="text-sm text-zinc-600 dark:text-zinc-400">{{ team.personal ? 'Personal · ' : '' }}{{ roleNames[team.role] }}</span>
                    </li>
                </ul>
            </div>
        </Section>

        <Section title="Make a team" description="You will be its owner, and can invite people to it.">
            <Form v-slot="{ errors, processing }" :action="routes.settings.teams.store()" reset-on-success class="grid gap-5">
                <TextField label="Name" name="name" required :error="errors.name" />
                <div>
                    <Button :disabled="processing">Make the team</Button>
                </div>
            </Form>
        </Section>
    </SettingsLayout>
</template>
