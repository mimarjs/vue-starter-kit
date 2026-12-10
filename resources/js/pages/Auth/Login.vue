<script setup lang="ts">
import { Form } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { create } from 'app/http/handlers/auth/login'
import Button from 'app/resources/js/components/Button.vue'
import SocialLogin from 'app/resources/js/components/SocialLogin.vue' // @social-login
import Status from 'app/resources/js/components/Status.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import TextLink from 'app/resources/js/components/TextLink.vue'
import AuthLayout from 'app/resources/js/layouts/AuthLayout.vue'

type Props = PageProps<typeof create>
const { flash } = defineProps<{ flash: Props['flash'] }>()
</script>

<template>
    <AuthLayout title="Sign in to your account" description="Enter your email address and password below to sign in.">
        <div v-if="flash.status !== null" class="mb-5">
            <Status>{{ flash.status }}</Status>
        </div>
        <!-- @social-login -->
        <SocialLogin />
        <!-- @end -->
        <Form v-slot="{ errors, processing }" :action="routes.auth.login.store()" :reset-on-error="['password']" class="grid gap-5">
            <TextField label="Email address" name="email" type="email" autocomplete="email" required autofocus :error="errors.email" />
            <TextField label="Password" name="password" type="password" autocomplete="current-password" required :error="errors.password">
                <template #aside>
                    <TextLink :href="routes.auth.password.create()" class="text-sm">Forgot your password?</TextLink>
                </template>
            </TextField>
            <label class="flex items-center gap-2 text-sm">
                <input type="checkbox" name="remember" class="size-4 rounded border-zinc-300" />
                Remember me
            </label>
            <Button :disabled="processing">Sign in</Button>
        </Form>
        <template #footer>
            No account yet? <TextLink :href="routes.auth.register.create()">Create one</TextLink>
        </template>
    </AuthLayout>
</template>
