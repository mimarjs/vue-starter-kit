<script setup lang="ts">
import { Form } from '@inertiajs/vue3'
import { routes } from 'app/generated/routes'
import Button from 'app/resources/js/components/Button.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import AuthLayout from 'app/resources/js/layouts/AuthLayout.vue'
</script>

<template>
    <AuthLayout title="Confirm your password" description="This part of the application asks for your password again before you go on.">
        <Form v-slot="{ errors, processing }" :action="routes.auth.confirmPassword.store()" reset-on-error class="grid gap-5">
            <TextField label="Password" name="password" type="password" autocomplete="current-password" required autofocus :error="errors.password" />
            <Button :disabled="processing">Confirm</Button>
        </Form>
    </AuthLayout>
</template>
