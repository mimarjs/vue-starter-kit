<script setup lang="ts">
import { Form, router } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { show } from 'app/http/handlers/settings/teams'
import Button from 'app/resources/js/components/Button.vue'
import Section from 'app/resources/js/components/Section.vue'
import Status from 'app/resources/js/components/Status.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import SettingsLayout from 'app/resources/js/layouts/SettingsLayout.vue'

type Props = PageProps<typeof show>
const { team, role, members, invitations, can, auth, flash } = defineProps<{
    team: Props['team']
    role: Props['role']
    members: Props['members']
    invitations: Props['invitations']
    can: Props['can']
    auth: Props['auth']
    flash: Props['flash']
}>()

const roleNames = { owner: 'Owner', admin: 'Admin', member: 'Member' }
const select = 'rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900'
const keep = { preserveScroll: true }

const changeRole = (member: number, event: Event) =>
    router.patch(routes.settings.teamMembers.update.url({ team: team.id, user: member }), { role: (event.target as HTMLSelectElement).value }, keep)
const leave = (member: number) => {
    if (window.confirm(`Leave ${team.name}?`)) router.delete(routes.settings.teamMembers.destroy.url({ team: team.id, user: member }))
}
const remove = (member: number) => router.delete(routes.settings.teamMembers.destroy.url({ team: team.id, user: member }), keep)
const cancel = (invitation: number) => router.delete(routes.settings.teamInvitations.destroy.url({ team: team.id, invitation }), keep)
const confirmDeletion = () => window.confirm(`Delete ${team.name}? This cannot be undone.`)
</script>

<template>
    <SettingsLayout :title="team.name">
        <Status v-if="flash.status !== null">{{ flash.status }}</Status>

        <Section title="Team name" :description="team.personal ? 'Your personal team, made when you signed up.' : 'The name everyone on the team sees.'">
            <Form v-slot="{ errors, processing }" :action="routes.settings.teams.update({ team: team.id })" :options="keep" class="grid gap-5">
                <TextField label="Name" name="name" :default-value="team.name" required :disabled="!can.update" :error="errors.name" />
                <div v-if="can.update">
                    <Button :disabled="processing">Save</Button>
                </div>
            </Form>
        </Section>

        <Section title="Members" description="An admin can rename the team, invite people and manage its members.">
            <ul class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <li v-for="member in members" :key="member.id" class="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                        <p class="font-medium">{{ member.name }}</p>
                        <p class="text-sm text-zinc-600 dark:text-zinc-400">{{ member.email }}</p>
                    </div>
                    <div class="flex items-center gap-2">
                        <select
                            v-if="can.update && member.role !== 'owner'"
                            :aria-label="`${member.name}’s role`"
                            :value="member.role"
                            :class="select"
                            @change="changeRole(member.id, $event)"
                        >
                            <option value="admin">Admin</option>
                            <option value="member">Member</option>
                        </select>
                        <span v-else class="text-sm text-zinc-600 dark:text-zinc-400">{{ roleNames[member.role] }}</span>
                        <template v-if="member.id === auth.user?.id">
                            <Button v-if="role !== 'owner'" type="button" variant="secondary" @click="leave(member.id)">Leave</Button>
                        </template>
                        <Button v-else-if="can.update && member.role !== 'owner'" type="button" variant="secondary" @click="remove(member.id)">
                            Remove
                        </Button>
                    </div>
                </li>
            </ul>
        </Section>

        <Section v-if="can.update" title="Invite someone" description="They get an email with a link that adds them to the team.">
            <div class="grid gap-5">
                <Form
                    v-slot="{ errors, processing }"
                    :action="routes.settings.teamInvitations.store({ team: team.id })"
                    :options="keep"
                    reset-on-success
                    class="grid gap-5"
                >
                    <TextField label="Email address" name="email" type="email" required :error="errors.email" />
                    <div class="grid gap-1.5">
                        <label for="role" class="text-sm font-medium">Role</label>
                        <select id="role" name="role" :class="select">
                            <option value="member" selected>Member</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <div>
                        <Button :disabled="processing">Invite</Button>
                    </div>
                </Form>
                <div v-if="invitations.length > 0">
                    <h3 class="text-sm font-medium">Waiting to accept</h3>
                    <ul class="mt-2 divide-y divide-zinc-200 dark:divide-zinc-800">
                        <li v-for="invitation in invitations" :key="invitation.id" class="flex items-center justify-between gap-3 py-2 text-sm">
                            <span>{{ invitation.email }} · {{ roleNames[invitation.role] }}</span>
                            <Button type="button" variant="secondary" @click="cancel(invitation.id)">Cancel</Button>
                        </li>
                    </ul>
                </div>
            </div>
        </Section>

        <Section v-if="can.delete" title="Delete the team" description="Its members leave it, and it cannot be undone.">
            <Form v-slot="{ processing }" :action="routes.settings.teams.destroy({ team: team.id })" :on-before="confirmDeletion">
                <Button variant="danger" :disabled="processing">Delete the team</Button>
            </Form>
        </Section>
    </SettingsLayout>
</template>
