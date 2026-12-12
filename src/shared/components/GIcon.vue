<script setup lang="ts">
withDefaults(defineProps<{ name: string; size?: 16 | 20 | 24 }>(), { size: 20 })
</script>
<template><span aria-hidden="true" class="inline-block shrink-0 select-none font-symbols leading-none font-normal tracking-normal normal-case" :class="{ 'text-[16px]': size === 16, 'text-[20px]': size === 20, 'text-[24px]': size === 24 }">{{ name }}</span></template>
