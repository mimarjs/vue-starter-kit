<script setup lang="ts">
import { Link } from '@inertiajs/vue3'
</script>

<!-- A link in running text. -->
<template>
    <Link
        class="text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-current dark:text-white dark:decoration-zinc-600"
    >
        <slot />
    </Link>
</template>
