<script setup lang="ts">
import { Form, Link } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { show } from 'app/http/handlers/auth/verification'
import Button from 'app/resources/js/components/Button.vue'
import Status from 'app/resources/js/components/Status.vue'
import AuthLayout from 'app/resources/js/layouts/AuthLayout.vue'

type Props = PageProps<typeof show>
const { email, flash } = defineProps<{ email: Props['email']; flash: Props['flash'] }>()
</script>

<template>
    <AuthLayout title="Verify your email address" description="Open the link we sent you to verify your address.">
        <div class="grid gap-5 text-center">
            <p class="text-sm text-zinc-600 dark:text-zinc-400">
                We sent it to <strong class="text-zinc-900 dark:text-white">{{ email }}</strong>. No mail? We can send another.
            </p>
            <Status v-if="flash.status !== null">{{ flash.status }}</Status>
            <Form v-slot="{ processing }" :action="routes.auth.verification.store()">
                <Button :disabled="processing" class="w-full">Send the link again</Button>
            </Form>
            <Link :href="routes.auth.login.destroy()" as="button" class="text-sm underline underline-offset-4">Sign out</Link>
        </div>
    </AuthLayout>
</template>
