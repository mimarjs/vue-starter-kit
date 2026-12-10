<script setup lang="ts">
/** A part of a settings page: a heading, what it is for, and its form. */
defineProps<{ title: string; description: string }>()
</script>

<template>
    <section class="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 class="font-semibold">{{ title }}</h2>
        <p class="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{{ description }}</p>
        <div class="mt-6"><slot /></div>
    </section>
</template>
