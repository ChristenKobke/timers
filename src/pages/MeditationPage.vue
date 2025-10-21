<template>
  <div class="page-container">
    <h1>Zazen Meditation</h1>

    <TimerDisplay :formatted-time="formattedTime" />

    <DurationPicker
        v-if="mounted"
        label="Duration"
        :model-value="selectedDuration"
        :options="meditationOptions"
        @update:model-value="handleDurationChange"
    />

    <div class="intervals-section">
      <h3>Bell Intervals</h3>

      <div class="interval-mode-toggle">
        <button
            class="toggle-btn"
            :class="{ active: intervalMode === 'regular' }"
            @click="intervalMode = 'regular'"
        >
          Regular
        </button>
        <button
            class="toggle-btn"
            :class="{ active: intervalMode === 'custom' }"
            @click="intervalMode = 'custom'"
        >
          Custom
        </button>
      </div>

      <div v-if="intervalMode === 'regular'" class="regular-interval">
        <IntervalSelector
            label="Ring bell every"
            :model-value="regularInterval"
            :options="intervalOptions"
            @update:model-value="regularInterval = $event"
        />
      </div>

      <div v-else class="custom-intervals">
        <div class="intervals-list">
          <div
              v-for="(interval, index) in customIntervals"
              :key="index"
              class="interval-item"
          >
            <input
                v-model.number="customIntervals[index]"
                type="number"
                min="1"
                :max="selectedDuration"
                placeholder="Minutes"
                class="interval-input"
            />
            <span class="interval-label">min</span>
            <button
                class="btn-icon-remove"
                @click="removeInterval(index)"
                title="Remove"
            >
              ✕
            </button>
          </div>
        </div>
        <button class="btn-add-interval" @click="addInterval">
          + Add Bell Time
        </button>
        <div v-if="sortedIntervals.length > 0" class="intervals-preview">
          <strong>Bells at:</strong> {{ formatIntervals() }}
        </div>
      </div>
    </div>

    <div v-if="nextBellIn !== null && isRunning" class="next-bell">
      Next bell: {{ formatTime(nextBellIn) }}
    </div>

    <div class="timer-controls">
      <button
          v-if="!isRunning"
          class="btn"
          @click="start"
      >
        Begin
      </button>
      <button
          v-else
          class="btn btn-secondary"
          @click="pause"
      >
        Pause
      </button>
      <button
          class="btn btn-secondary"
          @click="reset"
      >
        Reset
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import TimerDisplay from '../components/TimerDisplay.vue'
import IntervalSelector from '../components/IntervalSelector.vue'
import DurationPicker from '../components/DurationPicker.vue'
import { useTimer } from '../composables/useTimer'
import { useSounds } from '../composables/useSounds'
import { useDurationIntervals } from '../composables/useDurationIntervals'

const { playMeditationSound } = useSounds()
const { durationOptions: meditationOptions } = useDurationIntervals()

const mounted = ref(false)

const intervalOptions = [
  { value: 0, label: 'No bells' },
  { value: 1, label: '1 minute' },
  { value: 3, label: '3 minutes' },
  { value: 5, label: '5 minutes' },
  { value: 10, label: '10 minutes' },
  { value: 15, label: '15 minutes' }
]

const selectedDuration = ref(20)
const intervalMode = ref<'regular' | 'custom'>('regular')
const regularInterval = ref(5)
const customIntervals = ref<number[]>([5, 10, 15])
const bellRungAt = ref<number[]>([])

const {
  formattedTime,
  isRunning,
  start: startTimer,
  pause,
  reset: resetTimer,
  setDuration,
  remainingSeconds,
  totalSeconds
} = useTimer(selectedDuration.value, 'meditation')

const sortedIntervals = computed(() => {
  return [...customIntervals.value]
      .filter(i => i > 0 && i <= selectedDuration.value)
      .sort((a, b) => a - b)
})

const nextBellIn = computed(() => {
  if (!isRunning.value) return null

  const elapsedMinutes = (totalSeconds.value - remainingSeconds.value) / 60

  let intervals: number[] = []

  if (intervalMode.value === 'regular' && regularInterval.value > 0) {
    for (let i = regularInterval.value; i < selectedDuration.value; i += regularInterval.value) {
      intervals.push(i)
    }
  } else if (intervalMode.value === 'custom') {
    intervals = sortedIntervals.value
  }

  const nextBell = intervals.find(i => i > elapsedMinutes && !bellRungAt.value.includes(i))

  if (nextBell) {
    return (nextBell - elapsedMinutes) * 60
  }

  return null
})

const handleDurationChange = (value: number) => {
  selectedDuration.value = value
  setDuration(value)
  bellRungAt.value = []
}

const addInterval = () => {
  const lastInterval = customIntervals.value.length > 0
      ? Math.max(...customIntervals.value)
      : 0
  const newInterval = Math.min(lastInterval + 5, selectedDuration.value)
  customIntervals.value.push(newInterval)
}

const removeInterval = (index: number) => {
  customIntervals.value.splice(index, 1)
}

const formatIntervals = () => {
  if (sortedIntervals.value.length === 0) return 'No intervals set'
  return sortedIntervals.value.map(i => `${i} min`).join(', ')
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const start = () => {
  bellRungAt.value = []
  startTimer()
}

const reset = () => {
  bellRungAt.value = []
  resetTimer()
}

const vibrate = () => {
  const vibrationEnabled = localStorage.getItem('vibration-enabled') !== 'false'
  if (vibrationEnabled && 'vibrate' in navigator) {
    navigator.vibrate([200, 100, 200])
  }
}

// Check for bell rings
watch(remainingSeconds, () => {
  if (!isRunning.value) return

  const elapsedMinutes = Math.floor((totalSeconds.value - remainingSeconds.value) / 60)

  let intervals: number[] = []

  if (intervalMode.value === 'regular' && regularInterval.value > 0) {
    for (let i = regularInterval.value; i < selectedDuration.value; i += regularInterval.value) {
      intervals.push(i)
    }
  } else if (intervalMode.value === 'custom') {
    intervals = sortedIntervals.value
  }

  intervals.forEach(interval => {
    if (elapsedMinutes === interval && !bellRungAt.value.includes(interval)) {
      playMeditationSound()
      vibrate()
      bellRungAt.value.push(interval)
    }
  })
})

onMounted(() => {
  mounted.value = true
})
</script>

<style scoped>
.intervals-section {
  width: 100%;
  max-width: 500px;
  margin: 1.5rem 0;
  padding: 1.25rem;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background-color: var(--hover-color);
}

.intervals-section h3 {
  margin-bottom: 1rem;
  font-size: 1rem;
  font-weight: 600;
}

.interval-mode-toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
  padding: 0.25rem;
  background-color: var(--bg-color);
  border-radius: 8px;
}

.toggle-btn {
  padding: 0.75rem;
  background-color: transparent;
  color: var(--text-color);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  transition: all 0.2s ease;
}

.toggle-btn:hover {
  background-color: var(--hover-color);
}

.toggle-btn.active {
  background-color: var(--primary-color);
  color: white;
}

.regular-interval {
  margin-top: 0.5rem;
}

.custom-intervals {
  margin-top: 0.5rem;
}

.intervals-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.interval-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background-color: var(--bg-color);
  border-radius: 8px;
}

.interval-input {
  flex: 1;
  padding: 0.75rem;
  background-color: var(--bg-color);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 1rem;
  text-align: center;
}

.interval-input:focus {
  outline: none;
  border-color: var(--primary-color);
}

.interval-label {
  color: var(--secondary-color);
  font-size: 0.9rem;
  min-width: 30px;
}

.btn-icon-remove {
  width: 32px;
  height: 32px;
  background-color: var(--hover-color);
  color: var(--text-color);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.btn-icon-remove:hover {
  background-color: var(--border-color);
}

.btn-add-interval {
  width: 100%;
  padding: 0.75rem;
  background-color: var(--bg-color);
  color: var(--primary-color);
  border: 1px dashed var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-add-interval:hover {
  background-color: var(--hover-color);
  border-style: solid;
}

.intervals-preview {
  margin-top: 1rem;
  padding: 0.875rem;
  background-color: var(--bg-color);
  border-radius: 8px;
  font-size: 0.9rem;
  line-height: 1.5;
}

.intervals-preview strong {
  display: block;
  margin-bottom: 0.25rem;
  color: var(--primary-color);
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.next-bell {
  margin: 1rem 0;
  padding: 0.875rem 1.5rem;
  background-color: var(--primary-color);
  color: white;
  border-radius: 8px;
  font-weight: 500;
  font-size: 0.95rem;
}

@media (max-width: 768px) {
  .intervals-section {
    padding: 1rem;
    margin: 1rem 0;
  }

  .interval-item {
    padding: 0.5rem;
  }

  .interval-input {
    padding: 0.625rem;
    font-size: 0.95rem;
  }

  .btn-icon-remove {
    width: 36px;
    height: 36px;
  }

  .toggle-btn {
    padding: 0.625rem;
    font-size: 0.9rem;
  }
}
</style>

Simone