<script setup lang="ts">
import { Form } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { edit } from 'app/http/handlers/settings/password'
import Button from 'app/resources/js/components/Button.vue'
import Section from 'app/resources/js/components/Section.vue'
import Status from 'app/resources/js/components/Status.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import SettingsLayout from 'app/resources/js/layouts/SettingsLayout.vue'

type Props = PageProps<typeof edit>
const { flash } = defineProps<{ flash: Props['flash'] }>()
</script>

<template>
    <SettingsLayout title="Password">
        <Section title="Password" description="A long password you use nowhere else keeps the account safe.">
            <Form
                v-slot="{ errors, processing }"
                :action="routes.settings.password.update()"
                :options="{ preserveScroll: true }"
                reset-on-success
                reset-on-error
                class="grid gap-5"
            >
                <TextField
                    label="Current password"
                    name="currentPassword"
                    type="password"
                    autocomplete="current-password"
                    required
                    :error="errors.currentPassword"
                />
                <TextField label="New password" name="password" type="password" autocomplete="new-password" required :error="errors.password" />
                <TextField
                    label="Confirm new password"
                    name="passwordConfirmation"
                    type="password"
                    autocomplete="new-password"
                    required
                    :error="errors.passwordConfirmation"
                />
                <Status v-if="flash.status !== null">{{ flash.status }}</Status>
                <div>
                    <Button :disabled="processing">Save</Button>
                </div>
            </Form>
        </Section>
    </SettingsLayout>
</template>
