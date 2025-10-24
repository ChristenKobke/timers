<template>
  <div class="page-container">
    <h1>Pomodoro Timer</h1>

    <div v-if="sessionMode !== 'work'" class="session-badge break-badge">
      {{ sessionMode === 'short-break' ? 'Short Break' : 'Long Break' }}
    </div>

    <TimerDisplay :formatted-time="formattedTime" />

    <div class="session-stats">
      <div class="stat-item">
        <span class="stat-value">{{ completedToday }}</span>
        <span class="stat-label">Today</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">{{ pomodoroCount }}/{{ pomodorosUntilLongBreak }}</span>
        <span class="stat-label">Set Progress</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">{{ currentStreak }}</span>
        <span class="stat-label">Streak</span>
      </div>
    </div>

    <DurationPicker
        v-if="mounted && sessionMode === 'work'"
        label="Work Duration"
        :model-value="selectedDuration"
        :options="durationOptions"
        @update:model-value="handleDurationChange"
    />

    <div class="pomodoro-section">
      <h3>Pomodoro Settings</h3>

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
        <div class="preset-option">
          <span class="preset-label">Classic Pomodoro</span>
          <span class="preset-value">25 / 5 / 15 min</span>
        </div>
      </div>

      <div v-else class="custom-settings">
        <div class="settings-list">
          <div class="setting-item">
            <label>Short Break</label>
            <input
                v-model.number="shortBreakDuration"
                type="number"
                min="1"
                max="15"
                class="setting-input"
            />
            <span class="setting-unit">min</span>
          </div>

          <div class="setting-item">
            <label>Long Break</label>
            <input
                v-model.number="longBreakDuration"
                type="number"
                min="10"
                max="30"
                class="setting-input"
            />
            <span class="setting-unit">min</span>
          </div>

          <div class="setting-item">
            <label>Pomodoros/Set</label>
            <input
                v-model.number="pomodorosUntilLongBreak"
                type="number"
                min="2"
                max="8"
                class="setting-input"
            />
            <span class="setting-unit">cycles</span>
          </div>
        </div>

        <div class="settings-preview">
          <strong>Schedule:</strong> Work → {{ shortBreakDuration }}min break (×{{ pomodorosUntilLongBreak - 1 }}) → {{ longBreakDuration }}min break
        </div>
      </div>

      <div class="auto-start-options">
        <label class="switch-label">
          <input
              type="checkbox"
              v-model="autoStartBreaks"
              @change="saveSettings"
          />
          <span>Auto-start breaks</span>
        </label>
        <label class="switch-label">
          <input
              type="checkbox"
              v-model="autoStartWork"
              @change="saveSettings"
          />
          <span>Auto-start work sessions</span>
        </label>
      </div>
    </div>

    <div v-if="nextBreakIn !== null && isRunning && sessionMode === 'work'" class="next-break">
      Next break in: {{ formatTime(remainingSeconds) }}
    </div>

    <div v-if="sessionMode !== 'work' && !isRunning" class="break-message">
      Take a break! You've earned it 🎉
    </div>

    <div class="timer-controls">
      <button
          v-if="!isRunning"
          class="btn"
          @click="start"
      >
        {{ sessionMode === 'work' ? 'Start Work' : 'Start Break' }}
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
          v-if="sessionMode === 'work' && isRunning"
          class="btn btn-tertiary"
          @click="skipToBreak"
      >
        Skip to Break
      </button>
      <button
          v-if="sessionMode !== 'work' && !isRunning"
          class="btn btn-tertiary"
          @click="skipBreak"
      >
        Skip Break
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import TimerDisplay from '../components/TimerDisplay.vue'
import DurationPicker from '../components/DurationPicker.vue'
import { useTimer } from '../composables/useTimer'
import { useSounds } from '../composables/useSounds'
import { useDurationIntervals } from '../composables/useDurationIntervals'
import { useStats } from '../composables/useStats'

const { playTimerSound } = useSounds()
const { durationOptions } = useDurationIntervals()
const { addSession } = useStats()

const mounted = ref(false)
const settingsMode = ref<'preset' | 'custom'>('preset')
const sessionMode = ref<'work' | 'short-break' | 'long-break'>('work')

// Pomodoro settings
const selectedDuration = ref(25)
const shortBreakDuration = ref(5)
const longBreakDuration = ref(15)
const pomodorosUntilLongBreak = ref(4)
const pomodoroCount = ref(0)

// Auto-start settings
const autoStartBreaks = ref(localStorage.getItem('auto-start-breaks') === 'true')
const autoStartWork = ref(localStorage.getItem('auto-start-work') === 'true')

// Stats
const completedToday = ref(0)
const currentStreak = ref(0)

const {
  formattedTime,
  isRunning,
  start: startTimer,
  pause,
  reset: resetTimer,
  setDuration,
  remainingSeconds,
  totalSeconds
} = useTimer(selectedDuration.value, 'timer')

const nextBreakIn = computed(() => {
  if (sessionMode.value === 'work' && isRunning.value) {
    return remainingSeconds.value
  }
  return null
})

const handleDurationChange = (value: number) => {
  selectedDuration.value = value
  setDuration(value)
}

const saveSettings = () => {
  localStorage.setItem('auto-start-breaks', autoStartBreaks.value.toString())
  localStorage.setItem('auto-start-work', autoStartWork.value.toString())
  localStorage.setItem('short-break-duration', shortBreakDuration.value.toString())
  localStorage.setItem('long-break-duration', longBreakDuration.value.toString())
  localStorage.setItem('pomodoros-until-long-break', pomodorosUntilLongBreak.value.toString())
  localStorage.setItem('pomodoro-count', pomodoroCount.value.toString())
}

const loadSettings = () => {
  const savedShortBreak = localStorage.getItem('short-break-duration')
  const savedLongBreak = localStorage.getItem('long-break-duration')
  const savedPomodorosUntilLong = localStorage.getItem('pomodoros-until-long-break')
  const savedPomodoroCount = localStorage.getItem('pomodoro-count')

  if (savedShortBreak) shortBreakDuration.value = parseInt(savedShortBreak)
  if (savedLongBreak) longBreakDuration.value = parseInt(savedLongBreak)
  if (savedPomodorosUntilLong) pomodorosUntilLongBreak.value = parseInt(savedPomodorosUntilLong)
  if (savedPomodoroCount) pomodoroCount.value = parseInt(savedPomodoroCount)

  // Load today's stats
  loadTodayStats()
}

const loadTodayStats = () => {
  const sessions = JSON.parse(localStorage.getItem('timer-sessions') || '[]')
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const todaySessions = sessions.filter((s: any) => {
    const sessionDate = new Date(s.completedAt)
    sessionDate.setHours(0, 0, 0, 0)
    return sessionDate.getTime() === today.getTime() && s.type === 'timer'
  })

  completedToday.value = todaySessions.length

  // Calculate streak (sessions in consecutive days)
  let streak = 0
  let checkDate = new Date(today)

  while (true) {
    const dayStart = new Date(checkDate)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(checkDate)
    dayEnd.setHours(23, 59, 59, 999)

    const hasSessions = sessions.some((s: any) => {
      const sessionDate = new Date(s.completedAt)
      return sessionDate >= dayStart && sessionDate <= dayEnd && s.type === 'timer'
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

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const start = () => {
  startTimer()
}

const reset = () => {
  resetTimer()
}

const vibrate = () => {
  const vibrationEnabled = localStorage.getItem('vibration-enabled') !== 'false'
  if (vibrationEnabled && 'vibrate' in navigator) {
    navigator.vibrate([200, 100, 200, 100, 200])
  }
}

const completeWorkSession = () => {
  // Add completed work session to stats
  addSession('timer', selectedDuration.value)

  // Increment pomodoro count
  pomodoroCount.value++
  saveSettings()
  loadTodayStats()

  // Play sound and vibrate
  playTimerSound()
  vibrate()

  // Determine break type
  if (pomodoroCount.value >= pomodorosUntilLongBreak.value) {
    sessionMode.value = 'long-break'
    setDuration(longBreakDuration.value)
    pomodoroCount.value = 0 // Reset count after long break
    saveSettings()
  } else {
    sessionMode.value = 'short-break'
    setDuration(shortBreakDuration.value)
  }

  // Auto-start break if enabled
  if (autoStartBreaks.value) {
    setTimeout(() => {
      startTimer()
    }, 1000)
  }
}

const completeBreakSession = () => {
  playTimerSound()
  vibrate()

  // Return to work mode
  sessionMode.value = 'work'
  setDuration(selectedDuration.value)

  // Auto-start work if enabled
  if (autoStartWork.value) {
    setTimeout(() => {
      startTimer()
    }, 1000)
  }
}

const skipToBreak = () => {
  pause()
  completeWorkSession()
}

const skipBreak = () => {
  sessionMode.value = 'work'
  setDuration(selectedDuration.value)
}

// Watch for timer completion
watch(remainingSeconds, (newVal) => {
  if (newVal === 0 && isRunning.value) {
    if (sessionMode.value === 'work') {
      completeWorkSession()
    } else {
      completeBreakSession()
    }
  }
})

// Watch settings changes
watch([shortBreakDuration, longBreakDuration, pomodorosUntilLongBreak], () => {
  saveSettings()
})

onMounted(() => {
  mounted.value = true
  loadSettings()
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

.break-badge {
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

.pomodoro-section {
  width: 100%;
  max-width: 500px;
  margin: 1.5rem 0;
  padding: 1.25rem;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background-color: var(--hover-color);
}

.pomodoro-section h3 {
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
  margin-top: 0.5rem;
}

.preset-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background-color: var(--bg-color);
  border-radius: 8px;
}

.preset-label {
  font-weight: 500;
}

.preset-value {
  color: var(--secondary-color);
  font-size: 0.9rem;
}

.custom-settings {
  margin-top: 0.5rem;
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.setting-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background-color: var(--bg-color);
  border-radius: 8px;
}

.setting-item label {
  flex: 1;
  font-weight: 500;
  font-size: 0.95rem;
}

.setting-input {
  width: 70px;
  padding: 0.5rem;
  background-color: var(--bg-color);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 1rem;
  text-align: center;
}

.setting-input:focus {
  outline: none;
  border-color: var(--primary-color);
}

.setting-unit {
  color: var(--secondary-color);
  font-size: 0.9rem;
  min-width: 45px;
}

.settings-preview {
  padding: 0.875rem;
  background-color: var(--bg-color);
  border-radius: 8px;
  font-size: 0.85rem;
  line-height: 1.5;
}

.settings-preview strong {
  display: block;
  margin-bottom: 0.25rem;
  color: var(--primary-color);
  font-size: 0.8rem;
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

.next-break {
  margin: 1rem 0;
  padding: 0.875rem 1.5rem;
  background-color: var(--primary-color);
  color: white;
  border-radius: 8px;
  font-weight: 500;
  font-size: 0.95rem;
}

.break-message {
  margin: 1rem 0;
  padding: 1rem 1.5rem;
  background-color: var(--secondary-color);
  color: white;
  border-radius: 8px;
  font-weight: 500;
  text-align: center;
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

@media (max-width: 768px) {
  .pomodoro-section {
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

  .setting-item {
    padding: 0.5rem;
  }

  .setting-input {
    padding: 0.5rem;
    font-size: 0.95rem;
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
}
</style>