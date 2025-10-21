<template>
  <div class="timer-display">
    {{ formattedTime }}
  </div>
</template>

<script setup lang="ts">
defineProps<{
  formattedTime: string
}>()
</script>