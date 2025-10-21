<template>
  <div class="interval-selector">
    <label for="interval">{{ label }}</label>
    <select
        id="interval"
        :value="modelValue"
        @change="handleChange"
    >
      <option
          v-for="option in options"
          :key="option.value"
          :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
interface IntervalOption {
  value: number
  label: string
}

defineProps<{
  label: string
  modelValue: number
  options: IntervalOption[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const handleChange = (event: Event) => {
  const target = event.target as HTMLSelectElement
  emit('update:modelValue', Number(target.value))
}
</script>