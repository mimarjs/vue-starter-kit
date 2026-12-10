<script setup lang="ts">
import { Form, Link } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { computed } from 'vue'
import { routes } from 'app/generated/routes'
import type { edit } from 'app/http/handlers/settings/profile'
import Button from 'app/resources/js/components/Button.vue'
import Section from 'app/resources/js/components/Section.vue'
import Status from 'app/resources/js/components/Status.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import SettingsLayout from 'app/resources/js/layouts/SettingsLayout.vue'

type Props = PageProps<typeof edit>
const { auth, flash } = defineProps<{ auth: Props['auth']; flash: Props['flash'] }>()
const user = computed(() => auth.user!)

const confirmDeletion = () => window.confirm('Delete your account? This cannot be undone.')
</script>

<template>
    <SettingsLayout title="Profile">
        <Section title="Profile" description="Your name, and the email address you sign in with.">
            <Form v-slot="{ errors, processing }" :action="routes.settings.profile.update()" :options="{ preserveScroll: true }" class="grid gap-5">
                <TextField label="Name" name="name" autocomplete="name" :default-value="user.name" required :error="errors.name" />
                <TextField
                    label="Email address"
                    name="email"
                    type="email"
                    autocomplete="email"
                    :default-value="user.email"
                    required
                    :error="errors.email"
                />
                <p v-if="user.emailVerifiedAt === null" class="text-sm text-zinc-600 dark:text-zinc-400">
                    Your email address is not verified yet.
                    <Link :href="routes.auth.verification.store()" as="button" class="underline underline-offset-4">Send the link again</Link>
                </p>
                <Status v-if="flash.status !== null">{{ flash.status }}</Status>
                <div>
                    <Button :disabled="processing">Save</Button>
                </div>
            </Form>
        </Section>

        <Section title="Delete your account" description="Everything in it is deleted, and it cannot be undone.">
            <Form
                v-slot="{ errors, processing }"
                :action="routes.settings.profile.destroy()"
                :options="{ preserveScroll: true }"
                reset-on-error
                :on-before="confirmDeletion"
                class="grid gap-5"
            >
                <!-- @social-login -->
                <TextField
                    v-if="auth.hasPassword"
                    label="Password"
                    name="password"
                    type="password"
                    autocomplete="current-password"
                    required
                    :error="errors.password"
                />
                <!-- @else -->
                <!--
                <TextField label="Password" name="password" type="password" autocomplete="current-password" required :error="errors.password" />
                -->
                <!-- @end -->
                <div>
                    <Button variant="danger" :disabled="processing">Delete the account</Button>
                </div>
            </Form>
        </Section>
    </SettingsLayout>
</template>
