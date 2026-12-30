<script setup lang="ts">
defineProps<{ name: string }>()
</script>

<template>
  <svg aria-hidden="true" class="icon"><use :href="'#' + name" /></svg>
</template>
