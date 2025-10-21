<template>
  <div class="duration-picker">
    <label>{{ label }}</label>
    <div class="picker-container">
      <div class="picker-scroll" ref="scrollContainer">
        <div class="picker-spacer"></div>
        <div
            v-for="option in options"
            :key="option.value"
            class="picker-item"
            :class="{ selected: option.value === internalValue }"
            @click="selectValue(option.value)"
        >
          {{ option.label }}
        </div>
        <div class="picker-spacer"></div>
      </div>
      <div class="picker-highlight"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'

interface DurationOption {
  value: number
  label: string
}

const props = defineProps<{
  label: string
  modelValue: number
  options: DurationOption[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const scrollContainer = ref<HTMLElement | null>(null)
const internalValue = ref(props.modelValue)
const itemHeight = 48
let scrollTimeout: number | null = null

const selectValue = (value: number) => {
  internalValue.value = value
  emit('update:modelValue', value)
  scrollToValue(value, false)
}

const scrollToValue = (value: number, smooth: boolean = true) => {
  const index = props.options.findIndex(opt => opt.value === value)
  if (index !== -1 && scrollContainer.value) {
    scrollContainer.value.scrollTo({
      top: index * itemHeight,
      behavior: smooth ? 'smooth' : 'auto'
    })
  }
}

const handleScroll = () => {
  if (!scrollContainer.value) return

  if (scrollTimeout !== null) {
    clearTimeout(scrollTimeout)
  }

  scrollTimeout = window.setTimeout(() => {
    if (!scrollContainer.value) return

    const scrollTop = scrollContainer.value.scrollTop
    const index = Math.round(scrollTop / itemHeight)
    const clampedIndex = Math.max(0, Math.min(index, props.options.length - 1))

    if (props.options[clampedIndex]) {
      const newValue = props.options[clampedIndex].value
      if (newValue !== internalValue.value) {
        internalValue.value = newValue
        emit('update:modelValue', newValue)
      }
      scrollToValue(newValue, true)
    }
  }, 150)
}

onMounted(async () => {
  await nextTick()
  if (scrollContainer.value) {
    scrollContainer.value.addEventListener('scroll', handleScroll)
    scrollToValue(props.modelValue, false)
  }
})

watch(() => props.modelValue, (newValue) => {
  if (newValue !== internalValue.value) {
    internalValue.value = newValue
    scrollToValue(newValue, true)
  }
})
</script>

<style scoped>
.duration-picker {
  margin: 1rem 0;
  width: 100%;
  max-width: 500px;
}

.duration-picker label {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--secondary-color);
  font-size: 0.9rem;
  text-align: center;
}

.picker-container {
  position: relative;
  height: 192px;
  overflow: hidden;
  background-color: var(--hover-color);
  border-radius: 12px;
  border: 1px solid var(--border-color);
}

.picker-scroll {
  height: 100%;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.picker-scroll::-webkit-scrollbar {
  display: none;
}

.picker-spacer {
  height: 72px;
  flex-shrink: 0;
}

.picker-item {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  color: var(--secondary-color);
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.picker-item.selected {
  color: var(--text-color);
  font-weight: 600;
  font-size: 1.15rem;
}

.picker-highlight {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 48px;
  transform: translateY(-50%);
  border-top: 2px solid var(--primary-color);
  border-bottom: 2px solid var(--primary-color);
  background-color: rgba(37, 99, 235, 0.05);
  pointer-events: none;
}

@media (max-width: 768px) {
  .picker-container {
    height: 180px;
  }
}
</style>