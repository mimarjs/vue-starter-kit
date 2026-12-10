<script setup lang="ts">
import { Form } from '@inertiajs/vue3'
import { routes } from 'app/generated/routes'
import Button from 'app/resources/js/components/Button.vue'
import SocialLogin from 'app/resources/js/components/SocialLogin.vue' // @social-login
import TextField from 'app/resources/js/components/TextField.vue'
import TextLink from 'app/resources/js/components/TextLink.vue'
import AuthLayout from 'app/resources/js/layouts/AuthLayout.vue'
</script>

<template>
    <AuthLayout title="Create an account" description="Enter your details below to create your account.">
        <!-- @social-login -->
        <SocialLogin />
        <!-- @end -->
        <Form
            v-slot="{ errors, processing }"
            :action="routes.auth.register.store()"
            :reset-on-success="['password', 'passwordConfirmation']"
            class="grid gap-5"
        >
            <TextField label="Name" name="name" autocomplete="name" required autofocus :error="errors.name" />
            <TextField label="Email address" name="email" type="email" autocomplete="email" required :error="errors.email" />
            <TextField label="Password" name="password" type="password" autocomplete="new-password" required :error="errors.password" />
            <TextField
                label="Confirm password"
                name="passwordConfirmation"
                type="password"
                autocomplete="new-password"
                required
                :error="errors.passwordConfirmation"
            />
            <Button :disabled="processing">Create account</Button>
        </Form>
        <template #footer>
            Already have an account? <TextLink :href="routes.auth.login.create()">Sign in</TextLink>
        </template>
    </AuthLayout>
</template>
