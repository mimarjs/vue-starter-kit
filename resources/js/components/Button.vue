<script setup lang="ts">
type Variant = 'primary' | 'secondary' | 'danger'

const variants: Record<Variant, string> = {
    primary: 'bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200',
    secondary:
        'border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800',
    danger: 'bg-red-600 text-white hover:bg-red-500',
}

/** A button; a submit button unless `type` says otherwise. */
const { variant = 'primary', type = 'submit' } = defineProps<{ variant?: Variant; type?: 'submit' | 'button' | 'reset' }>()
</script>

<template>
    <button
        :type="type"
        :class="`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${variants[variant]}`"
    >
        <slot />
    </button>
</template>
