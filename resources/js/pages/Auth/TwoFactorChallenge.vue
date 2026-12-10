<script setup lang="ts">
import { Form } from '@inertiajs/vue3'
import { ref } from 'vue'
import { routes } from 'app/generated/routes'
import Button from 'app/resources/js/components/Button.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import AuthLayout from 'app/resources/js/layouts/AuthLayout.vue'

const recovery = ref(false)
</script>

<template>
    <AuthLayout
        title="Two-factor authentication"
        :description="
            recovery
                ? 'Enter one of the recovery codes you saved when you turned two-factor authentication on.'
                : 'Enter the code from your authenticator app.'
        "
    >
        <Form v-slot="{ errors, processing }" :action="routes.auth.twoFactorChallenge.store()" reset-on-error class="grid gap-5">
            <TextField
                v-if="recovery"
                key="recoveryCode"
                label="Recovery code"
                name="recoveryCode"
                autocomplete="off"
                required
                autofocus
                :error="errors.recoveryCode"
            />
            <TextField
                v-else
                key="code"
                label="Code"
                name="code"
                inputmode="numeric"
                autocomplete="one-time-code"
                required
                autofocus
                :error="errors.code"
            />
            <Button :disabled="processing">Sign in</Button>
            <button type="button" class="text-sm text-zinc-600 underline underline-offset-4 dark:text-zinc-400" @click="recovery = !recovery">
                {{ recovery ? 'Use a code from the app instead' : 'Use a recovery code instead' }}
            </button>
        </Form>
    </AuthLayout>
</template>
