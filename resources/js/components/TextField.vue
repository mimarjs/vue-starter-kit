<script setup lang="ts">
import { useId } from 'vue'

// The input gets the attributes given to the field (type, autocomplete, required…), not the wrapper.
defineOptions({ inheritAttrs: false })

/** A labelled input with its validation message, and what to show beside the label in the `aside` slot. */
const { label, name, error, defaultValue } = defineProps<{
    label: string
    name: string
    /** The field's validation message. */
    error?: string | undefined
    /** The value the field starts with. The browser keeps what is typed over it, and a form reset brings it back. */
    defaultValue?: string | undefined
}>()

const id = useId()
</script>

<template>
    <div class="grid gap-1.5">
        <div class="flex items-center justify-between">
            <label :for="id" class="text-sm font-medium">{{ label }}</label>
            <slot name="aside" />
        </div>
        <input
            :id="id"
            :name="name"
            :value.attr="defaultValue"
            :aria-invalid="error !== undefined"
            :aria-describedby="error === undefined ? undefined : `${id}-error`"
            class="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-xs outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 aria-invalid:border-red-500 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:ring-zinc-800"
            v-bind="$attrs"
        />
        <p v-if="error !== undefined" :id="`${id}-error`" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
    </div>
</template>
