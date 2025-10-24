<template>
  <div class="page-container">
    <h1>Zazen Meditation</h1>

    <div class="session-badge meditation-badge">
      Meditation Session
    </div>

    <TimerDisplay :formatted-time="formattedTime" />

    <div class="session-stats">
      <div class="stat-item">
        <span class="stat-value">{{ completedToday }}</span>
        <span class="stat-label">Today</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">{{ totalMinutesToday }}</span>
        <span class="stat-label">Minutes</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">{{ currentStreak }}</span>
        <span class="stat-label">Streak</span>
      </div>
    </div>

    <DurationPicker
        v-if="mounted"
        label="Duration"
        :model-value="selectedDuration"
        :options="meditationOptions"
        @update:model-value="handleDurationChange"
    />

    <div class="meditation-section">
      <h3>Meditation Settings</h3>

      <div class="setting-mode-toggle">
        <button
            class="toggle-btn"
            :class="{ active: settingsMode === 'preset' }"
            @click="settingsMode = 'preset'"
        >
          Preset
        </button>
        <button
            class="toggle-btn"
            :class="{ active: settingsMode === 'custom' }"
            @click="settingsMode = 'custom'"
        >
          Custom
        </button>
      </div>

      <div v-if="settingsMode === 'preset'" class="preset-settings">
        <div
            v-for="preset in presetOptions"
            :key="preset.name"
            class="preset-option"
            :class="{ active: selectedPreset === preset.name }"
            @click="applyPreset(preset)"
        >
          <div class="preset-content">
            <strong>{{ preset.name }}</strong>
            <span class="preset-description">{{ preset.description }}</span>
          </div>
        </div>
      </div>

      <div v-else class="custom-settings">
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

          <div class="quick-add-buttons">
            <button class="btn-quick-add" @click="quickAddInterval(1)">+1 min</button>
            <button class="btn-quick-add" @click="quickAddInterval(5)">+5 min</button>
            <button class="btn-quick-add" @click="quickAddInterval(10)">+10 min</button>
          </div>

          <button class="btn-add-interval" @click="addInterval">
            + Add Bell Time
          </button>

          <div v-if="sortedIntervals.length > 0" class="intervals-preview">
            <strong>Bells at:</strong> {{ formatIntervals() }}
          </div>
        </div>
      </div>

      <div class="auto-start-options">
        <label class="switch-label">
          <input
              type="checkbox"
              v-model="autoRepeat"
              @change="saveSettings"
          />
          <span>Auto-repeat session</span>
        </label>
        <label class="switch-label">
          <input
              type="checkbox"
              v-model="preparationTime"
              @change="saveSettings"
          />
          <span>10-second preparation</span>
        </label>
        <label class="switch-label">
          <input
              type="checkbox"
              v-model="closingBell"
              @change="saveSettings"
          />
          <span>Closing bell at end</span>
        </label>
      </div>
    </div>

    <div v-if="preparationCountdown > 0" class="preparation-notice">
      Starting in {{ preparationCountdown }} seconds... 🧘
    </div>

    <div v-if="nextBellIn !== null && isRunning" class="next-bell">
      Next bell: {{ formatTime(nextBellIn) }}
    </div>

    <div v-if="sessionCompleted && !isRunning" class="completion-message">
      <div class="completion-text">Session Complete! 🙏</div>
      <div class="completion-stats">
        {{ selectedDuration }} minutes of mindfulness
      </div>
    </div>

    <div class="timer-controls">
      <button
          v-if="!isRunning && !preparationActive"
          class="btn"
          @click="start"
      >
        Begin Meditation
      </button>
      <button
          v-else-if="preparationActive"
          class="btn btn-secondary"
          @click="cancelPreparation"
      >
        Cancel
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
      <button
          v-if="settingsMode === 'custom' && intervalMode === 'custom'"
          class="btn btn-tertiary"
          @click="testBell"
      >
        🔔 Test Bell
      </button>
    </div>

    <div v-if="recentSessions.length > 0" class="recent-sessions">
      <h4>Recent Sessions</h4>
      <div class="session-list">
        <div
            v-for="session in recentSessions"
            :key="session.id"
            class="session-item-compact"
        >
          <span class="session-duration">{{ session.duration }}m</span>
          <span class="session-time">{{ formatSessionTime(session.completedAt) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import TimerDisplay from '../components/TimerDisplay.vue'
import IntervalSelector from '../components/IntervalSelector.vue'
import DurationPicker from '../components/DurationPicker.vue'
import { useTimer } from '../composables/useTimer'
import { useSounds } from '../composables/useSounds'
import { useDurationIntervals } from '../composables/useDurationIntervals'

const { playMeditationSound } = useSounds()
const { durationOptions: meditationOptions } = useDurationIntervals()

const mounted = ref(false)
const settingsMode = ref<'preset' | 'custom'>('custom')
const selectedPreset = ref('')
const sessionCompleted = ref(false)
const preparationActive = ref(false)
const preparationCountdown = ref(0)
let preparationInterval: number | null = null

// Stats
const completedToday = ref(0)
const totalMinutesToday = ref(0)
const currentStreak = ref(0)
const recentSessions = ref<any[]>([])

// Settings
const autoRepeat = ref(localStorage.getItem('auto-repeat-meditation') === 'true')
const preparationTime = ref(localStorage.getItem('preparation-time') === 'true')
const closingBell = ref(localStorage.getItem('closing-bell') === 'true')

const presetOptions = [
  {
    name: 'Quick Session',
    description: '5 min, bells every 1 min',
    duration: 5,
    intervalMode: 'regular',
    interval: 1
  },
  {
    name: 'Standard Practice',
    description: '20 min, bells every 5 min',
    duration: 20,
    intervalMode: 'regular',
    interval: 5
  },
  {
    name: 'Deep Meditation',
    description: '45 min, bells every 10 min',
    duration: 45,
    intervalMode: 'regular',
    interval: 10
  },
  {
    name: 'Silent Practice',
    description: '30 min, no bells',
    duration: 30,
    intervalMode: 'regular',
    interval: 0
  }
]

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

const saveSettings = () => {
  localStorage.setItem('auto-repeat-meditation', autoRepeat.value.toString())
  localStorage.setItem('preparation-time', preparationTime.value.toString())
  localStorage.setItem('closing-bell', closingBell.value.toString())
}

const loadSettings = () => {
  loadTodayStats()
  loadRecentSessions()
}

const loadTodayStats = () => {
  const sessions = JSON.parse(localStorage.getItem('timer-sessions') || '[]')
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const todaySessions = sessions.filter((s: any) => {
    const sessionDate = new Date(s.completedAt)
    sessionDate.setHours(0, 0, 0, 0)
    return sessionDate.getTime() === today.getTime() && s.type === 'meditation'
  })

  completedToday.value = todaySessions.length
  totalMinutesToday.value = todaySessions.reduce((sum: number, s: any) => sum + s.duration, 0)

  // Calculate streak
  let streak = 0
  let checkDate = new Date(today)

  while (true) {
    const dayStart = new Date(checkDate)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(checkDate)
    dayEnd.setHours(23, 59, 59, 999)

    const hasSessions = sessions.some((s: any) => {
      const sessionDate = new Date(s.completedAt)
      return sessionDate >= dayStart && sessionDate <= dayEnd && s.type === 'meditation'
    })

    if (hasSessions) {
      streak++
      checkDate.setDate(checkDate.getDate() - 1)
    } else {
      break
    }
  }

  currentStreak.value = streak
}

const loadRecentSessions = () => {
  const sessions = JSON.parse(localStorage.getItem('timer-sessions') || '[]')
  const meditationSessions = sessions
      .filter((s: any) => s.type === 'meditation')
      .sort((a: any, b: any) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
      .slice(0, 5)

  recentSessions.value = meditationSessions
}

const applyPreset = (preset: any) => {
  selectedPreset.value = preset.name
  selectedDuration.value = preset.duration
  intervalMode.value = preset.intervalMode
  regularInterval.value = preset.interval
  setDuration(preset.duration)
}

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

const quickAddInterval = (increment: number) => {
  const lastInterval = customIntervals.value.length > 0
      ? Math.max(...customIntervals.value)
      : 0
  const newInterval = Math.min(lastInterval + increment, selectedDuration.value)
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

const formatSessionTime = (dateStr: string) => {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))

  if (diffHours < 1) {
    const diffMins = Math.floor(diffMs / (1000 * 60))
    return `${diffMins}m ago`
  } else if (diffHours < 24) {
    return `${diffHours}h ago`
  } else {
    return date.toLocaleDateString('en', { month: 'short', day: 'numeric' })
  }
}

const startPreparation = () => {
  preparationActive.value = true
  preparationCountdown.value = 10

  preparationInterval = window.setInterval(() => {
    preparationCountdown.value--

    if (preparationCountdown.value <= 0) {
      cancelPreparation()
      bellRungAt.value = []
      startTimer()
    }
  }, 1000)
}

const cancelPreparation = () => {
  if (preparationInterval) {
    clearInterval(preparationInterval)
    preparationInterval = null
  }
  preparationActive.value = false
  preparationCountdown.value = 0
}

const start = () => {
  sessionCompleted.value = false

  if (preparationTime.value && !preparationActive.value) {
    startPreparation()
  } else {
    bellRungAt.value = []
    startTimer()
  }
}

const reset = () => {
  cancelPreparation()
  bellRungAt.value = []
  sessionCompleted.value = false
  resetTimer()
}

const testBell = () => {
  playMeditationSound()
}

const vibrate = () => {
  const vibrationEnabled = localStorage.getItem('vibration-enabled') !== 'false'
  if (vibrationEnabled && 'vibrate' in navigator) {
    navigator.vibrate([200, 100, 200])
  }
}

const completeSession = () => {
  sessionCompleted.value = true

  if (closingBell.value) {
    playMeditationSound()
    setTimeout(() => {
      playMeditationSound()
    }, 1000)
  }

  vibrate()
  loadTodayStats()
  loadRecentSessions()

  if (autoRepeat.value) {
    setTimeout(() => {
      start()
    }, 3000)
  }
}

// Check for bell rings and completion
watch(remainingSeconds, (newVal) => {
  if (!isRunning.value) return

  // Check for completion
  if (newVal === 0) {
    completeSession()
    return
  }

  // Check for bell rings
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
  loadSettings()
})

onUnmounted(() => {
  cancelPreparation()
})
</script>

<style scoped>
.session-badge {
  display: inline-block;
  padding: 0.5rem 1.5rem;
  margin-bottom: 1rem;
  border-radius: 20px;
  font-weight: 600;
  font-size: 0.9rem;
}

.meditation-badge {
  background-color: var(--secondary-color);
  color: white;
}

.session-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin: 1.5rem 0;
  width: 100%;
  max-width: 500px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem;
  background-color: var(--hover-color);
  border-radius: 8px;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--primary-color);
}

.stat-label {
  font-size: 0.8rem;
  color: var(--secondary-color);
  margin-top: 0.25rem;
}

.meditation-section {
  width: 100%;
  max-width: 500px;
  margin: 1.5rem 0;
  padding: 1.25rem;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background-color: var(--hover-color);
}

.meditation-section h3 {
  margin-bottom: 1rem;
  font-size: 1rem;
  font-weight: 600;
}

.setting-mode-toggle {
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

.preset-settings {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.preset-option {
  padding: 1rem;
  background-color: var(--bg-color);
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.preset-option:hover {
  border-color: var(--border-color);
}

.preset-option.active {
  border-color: var(--primary-color);
  background-color: rgba(37, 99, 235, 0.1);
}

.preset-content {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.preset-content strong {
  font-size: 0.95rem;
}

.preset-description {
  font-size: 0.85rem;
  color: var(--secondary-color);
}

.custom-settings {
  margin-top: 0.5rem;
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

.quick-add-buttons {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.btn-quick-add {
  padding: 0.625rem;
  background-color: var(--bg-color);
  color: var(--primary-color);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-quick-add:hover {
  background-color: var(--hover-color);
  border-color: var(--primary-color);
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

.auto-start-options {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-color);
}

.switch-label {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
}

.switch-label input[type="checkbox"] {
  width: 48px;
  height: 26px;
  appearance: none;
  background-color: var(--border-color);
  border-radius: 13px;
  position: relative;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.switch-label input[type="checkbox"]::before {
  content: '';
  position: absolute;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: white;
  top: 2px;
  left: 2px;
  transition: transform 0.2s ease;
}

.switch-label input[type="checkbox"]:checked {
  background-color: var(--primary-color);
}

.switch-label input[type="checkbox"]:checked::before {
  transform: translateX(22px);
}

.preparation-notice {
  margin: 1rem 0;
  padding: 1rem 1.5rem;
  background-color: var(--secondary-color);
  color: white;
  border-radius: 8px;
  font-weight: 500;
  text-align: center;
  font-size: 1.1rem;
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

.completion-message {
  margin: 1rem 0;
  padding: 1.5rem;
  background-color: var(--primary-color);
  color: white;
  border-radius: 8px;
  text-align: center;
}

.completion-text {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.completion-stats {
  font-size: 0.95rem;
  opacity: 0.9;
}

.timer-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 2rem 0;
  justify-content: center;
}

.btn-tertiary {
  background-color: var(--hover-color);
  color: var(--text-color);
  border: 1px solid var(--border-color);
}

.recent-sessions {
  width: 100%;
  max-width: 500px;
  margin: 2rem 0;
  padding: 1rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background-color: var(--hover-color);
}

.recent-sessions h4 {
  margin-bottom: 0.75rem;
  font-size: 0.9rem;
  color: var(--secondary-color);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.session-item-compact {
  display: flex;
  justify-content: space-between;
  padding: 0.625rem;
  background-color: var(--bg-color);
  border-radius: 6px;
  font-size: 0.9rem;
}

.session-duration {
  font-weight: 600;
  color: var(--primary-color);
}

.session-time {
  color: var(--secondary-color);
}

@media (max-width: 768px) {
  .meditation-section {
    padding: 1rem;
    margin: 1rem 0;
  }

  .session-stats {
    gap: 0.5rem;
  }

  .stat-item {
    padding: 0.75rem;
  }

  .stat-value {
    font-size: 1.25rem;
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

  .timer-controls {
    flex-direction: column;
    width: 100%;
  }

  .btn {
    width: 100%;
  }

  .quick-add-buttons {
    gap: 0.5rem;
  }

  .btn-quick-add {
    padding: 0.5rem;
    font-size: 0.8rem;
  }
}
</style>