<script setup lang="ts">
import { Form, router } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { edit } from 'app/http/handlers/settings/two-factor'
import Button from 'app/resources/js/components/Button.vue'
import Section from 'app/resources/js/components/Section.vue'
import Status from 'app/resources/js/components/Status.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import SettingsLayout from 'app/resources/js/layouts/SettingsLayout.vue'

type Props = PageProps<typeof edit>
const { enabled, setup, recoveryCodes, flash } = defineProps<{
    enabled: Props['enabled']
    setup: Props['setup']
    recoveryCodes?: Props['recoveryCodes']
    flash: Props['flash']
}>()

const showCodes = () => router.reload({ only: ['recoveryCodes'] })
const cancel = () => router.delete(routes.settings.twoFactor.destroy.url(), { preserveScroll: true })
</script>

<template>
    <SettingsLayout title="Two-factor authentication">
        <Section
            title="Two-factor authentication"
            description="When it is on, signing in asks for a code from an authenticator app on your phone as well as your password."
        >
            <div class="grid gap-5">
                <Status v-if="flash.status !== null">{{ flash.status }}</Status>
                <template v-if="enabled">
                    <p class="text-sm">Two-factor authentication is on.</p>
                    <Form v-slot="{ processing }" :action="routes.settings.twoFactor.destroy()" :options="{ preserveScroll: true }">
                        <Button variant="danger" :disabled="processing">Turn off</Button>
                    </Form>
                </template>
                <Form v-else-if="setup === null" v-slot="{ processing }" :action="routes.settings.twoFactor.store()" :options="{ preserveScroll: true }">
                    <Button :disabled="processing">Turn on</Button>
                </Form>
                <template v-else>
                    <p class="text-sm">
                        Scan the QR code with your authenticator app (1Password, Google Authenticator, Authy…), or type the setup key into it.
                        Then enter the code it shows.
                    </p>
                    <!-- The SVG is made on the server from the setup URL: it holds no markup from the user. -->
                    <div class="size-48 rounded-md bg-white p-2" v-html="setup.qrCode" />
                    <p class="text-sm">
                        Setup key: <code class="font-mono break-all select-all">{{ setup.key }}</code>
                    </p>
                    <Form
                        v-slot="{ errors, processing }"
                        :action="routes.settings.twoFactor.update()"
                        :options="{ preserveScroll: true }"
                        reset-on-error
                        :on-success="showCodes"
                        class="grid gap-5"
                    >
                        <TextField label="Code" name="code" inputmode="numeric" autocomplete="one-time-code" required :error="errors.code" />
                        <div class="flex gap-3">
                            <Button :disabled="processing">Confirm</Button>
                            <Button type="button" variant="secondary" @click="cancel">Cancel</Button>
                        </div>
                    </Form>
                </template>
            </div>
        </Section>

        <Section
            v-if="enabled"
            title="Recovery codes"
            description="If you lose your phone, each of these codes signs you in once in place of a code from the app. Keep them somewhere safe."
        >
            <div class="grid gap-5">
                <div v-if="recoveryCodes === undefined">
                    <Button type="button" variant="secondary" @click="showCodes">Show recovery codes</Button>
                </div>
                <ul v-else class="grid gap-1 rounded-md bg-zinc-100 p-4 font-mono text-sm dark:bg-zinc-800" aria-label="Recovery codes">
                    <li v-for="code in recoveryCodes" :key="code">{{ code }}</li>
                </ul>
                <Form
                    v-slot="{ processing }"
                    :action="routes.settings.twoFactor.regenerate()"
                    :options="{ preserveScroll: true }"
                    :on-success="showCodes"
                >
                    <Button variant="secondary" :disabled="processing">Make new recovery codes</Button>
                </Form>
            </div>
        </Section>
    </SettingsLayout>
</template>
