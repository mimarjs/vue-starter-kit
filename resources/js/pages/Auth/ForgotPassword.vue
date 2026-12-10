<script setup lang="ts">
import { Form } from '@inertiajs/vue3'
import type { PageProps } from 'mimarjs/client'
import { routes } from 'app/generated/routes'
import type { create } from 'app/http/handlers/auth/password'
import Button from 'app/resources/js/components/Button.vue'
import Status from 'app/resources/js/components/Status.vue'
import TextField from 'app/resources/js/components/TextField.vue'
import TextLink from 'app/resources/js/components/TextLink.vue'
import AuthLayout from 'app/resources/js/layouts/AuthLayout.vue'

type Props = PageProps<typeof create>
const { flash } = defineProps<{ flash: Props['flash'] }>()
</script>

<template>
    <AuthLayout title="Forgot your password?" description="Enter your email address and we will send you a link to choose a new one.">
        <div v-if="flash.status !== null" class="mb-5">
            <Status>{{ flash.status }}</Status>
        </div>
        <Form v-slot="{ errors, processing }" :action="routes.auth.password.store()" class="grid gap-5">
            <TextField label="Email address" name="email" type="email" autocomplete="email" required autofocus :error="errors.email" />
            <Button :disabled="processing">Email me a link</Button>
        </Form>
        <template #footer>
            Remembered it? <TextLink :href="routes.auth.login.create()">Sign in</TextLink>
        </template>
    </AuthLayout>
</template>
