<script setup lang="ts">
import { Form } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { edit } from 'app/http/handlers/auth/password'
import Button from 'app/resources/js/components/Button.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import AuthLayout from 'app/resources/js/layouts/AuthLayout.vue'

type Props = PageProps<typeof edit>
const { token, email } = defineProps<{ token: Props['token']; email: Props['email'] }>()
</script>

<template>
    <AuthLayout title="Choose a new password" description="Enter a new password for your account.">
        <Form
            v-slot="{ errors, processing }"
            :action="routes.auth.password.update()"
            :reset-on-success="['password', 'passwordConfirmation']"
            class="grid gap-5"
        >
            <input type="hidden" name="token" :value="token" />
            <TextField
                label="Email address"
                name="email"
                type="email"
                autocomplete="email"
                :default-value="email"
                required
                :readonly="email !== ''"
                :error="errors.email"
            />
            <TextField
                label="New password"
                name="password"
                type="password"
                autocomplete="new-password"
                required
                autofocus
                :error="errors.password"
            />
            <TextField
                label="Confirm new password"
                name="passwordConfirmation"
                type="password"
                autocomplete="new-password"
                required
                :error="errors.passwordConfirmation"
            />
            <Button :disabled="processing">Save the new password</Button>
        </Form>
    </AuthLayout>
</template>
