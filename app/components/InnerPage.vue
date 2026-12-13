<script setup lang="ts">
const props = defineProps<{ title: string }>()
useHead({ title: props.title })
</script>

<template>
  <section class="panel">
    <NuxtLink class="underline" to="/">Kembali ke beranda</NuxtLink>
    <NaruMascot :pose="1" class="mx-auto w-30" alt="Naru mendengarkan" />
    <h1>{{ title }}</h1>
    <slot />
  </section>
</template>
