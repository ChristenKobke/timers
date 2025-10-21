<template>
  <Transition name="settings">
    <div v-if="isOpen" class="settings-overlay" @click="handleBackdropClick">
      <div class="settings-panel" @click.stop>
        <div class="settings-header">
          <h2>Settings</h2>
          <button class="close-btn" @click="close">✕</button>
        </div>

        <div class="settings-content">
          <!-- Theme Selection -->
          <section class="settings-section">
            <h3>Theme</h3>
            <div class="theme-options">
              <button
                  class="theme-option"
                  :class="{ active: currentTheme === 'day' }"
                  @click="setTheme('day')"
              >
                <span class="theme-icon">☀️</span>
                <span>Day</span>
              </button>
              <button
                  class="theme-option"
                  :class="{ active: currentTheme === 'night' }"
                  @click="setTheme('night')"
              >
                <span class="theme-icon">🌙</span>
                <span>Night</span>
              </button>
            </div>
          </section>

          <!-- Timer Sounds -->
          <section class="settings-section">
            <h3>Timer Sound</h3>
            <div class="sound-selector">
              <select v-model="selectedTimerSound" @change="handleTimerSoundChange">
                <option
                    v-for="sound in timerSounds"
                    :key="sound.id"
                    :value="sound.id"
                >
                  {{ sound.name }}
                </option>
              </select>
              <button class="btn-play" @click="playTimerSound" title="Test sound">▶️</button>
            </div>
            <div class="sound-upload">
              <input
                  type="file"
                  ref="timerFileInput"
                  accept="audio/*"
                  @change="handleTimerFileUpload"
                  style="display: none"
              />
              <button class="btn-upload" @click="triggerTimerUpload">
                + Add Timer Sound
              </button>
            </div>
            <div v-if="customTimerSounds.length > 0" class="custom-sounds">
              <div
                  v-for="sound in customTimerSounds"
                  :key="sound.id"
                  class="custom-sound-item"
              >
                <span>{{ sound.name }}</span>
                <button
                    v-if="!sound.id.startsWith('preset-')"
                    class="btn-remove"
                    @click="removeTimerSound(sound.id)"
                    title="Remove"
                >
                  🗑️
                </button>
              </div>
            </div>
          </section>

          <!-- Meditation Sounds -->
          <section class="settings-section">
            <h3>Meditation Bell Sound</h3>
            <div class="sound-selector">
              <select v-model="selectedMeditationSound" @change="handleMeditationSoundChange">
                <option
                    v-for="sound in meditationSounds"
                    :key="sound.id"
                    :value="sound.id"
                >
                  {{ sound.name }}
                </option>
              </select>
              <button class="btn-play" @click="playMeditationSound" title="Test sound">▶️</button>
            </div>
            <div class="sound-upload">
              <input
                  type="file"
                  ref="meditationFileInput"
                  accept="audio/*"
                  @change="handleMeditationFileUpload"
                  style="display: none"
              />
              <button class="btn-upload" @click="triggerMeditationUpload">
                + Add Bell Sound
              </button>
            </div>
            <div v-if="customMeditationSounds.length > 0" class="custom-sounds">
              <div
                  v-for="sound in customMeditationSounds"
                  :key="sound.id"
                  class="custom-sound-item"
              >
                <span>{{ sound.name }}</span>
                <button
                    v-if="!sound.id.startsWith('preset-')"
                    class="btn-remove"
                    @click="removeMeditationSound(sound.id)"
                    title="Remove"
                >
                  🗑️
                </button>
              </div>
            </div>
          </section>

          <!-- Vibration -->
          <section class="settings-section">
            <h3>Vibration</h3>
            <label class="switch-label">
              <input
                  type="checkbox"
                  v-model="vibrationEnabled"
                  @change="toggleVibration"
              />
              <span>Enable vibration on completion</span>
            </label>
          </section>

          <!-- Keep Screen On -->
          <section class="settings-section">
            <h3>Display</h3>
            <label class="switch-label">
              <input
                  type="checkbox"
                  v-model="keepScreenOn"
                  @change="toggleKeepScreenOn"
              />
              <span>Keep screen on during timer</span>
            </label>
          </section>

          <!-- Data Management -->
          <section class="settings-section">
            <h3>Data Backup</h3>
            <div class="data-buttons">
              <button class="btn-data" @click="exportData">
                📥 Export Data (CSV)
              </button>
              <button class="btn-data" @click="triggerImport">
                📤 Import Data (CSV)
              </button>
              <input
                  type="file"
                  ref="importFileInput"
                  accept=".csv"
                  @change="handleImportFile"
                  style="display: none"
              />
            </div>
            <p class="data-info">
              Export your session history as CSV for backup or import to restore data.
            </p>
          </section>

          <!-- Duration Intervals -->
          <section class="settings-section">
            <h3>Duration Settings</h3>
            <button class="expandable-btn" @click="toggleIntervalSettings">
              <span>Scroll picker intervals</span>
              <span class="expand-icon">{{ intervalSettingsOpen ? '−' : '+' }}</span>
            </button>

            <Transition name="expand">
              <div v-if="intervalSettingsOpen" class="expandable-content">
                <div class="mini-picker-container">
                  <div class="mini-picker-scroll" ref="intervalScrollContainer">
                    <div class="mini-picker-spacer"></div>
                    <div
                        v-for="option in intervalPresetOptions"
                        :key="option.value"
                        class="mini-picker-item"
                        :class="{ selected: option.value === intervalPreset }"
                        @click="selectIntervalPreset(option.value)"
                    >
                      <strong>{{ option.label }}</strong>
                      <span>{{ option.description }}</span>
                    </div>
                    <div class="mini-picker-spacer"></div>
                  </div>
                  <div class="mini-picker-highlight"></div>
                </div>

                <div v-if="intervalPreset === 'custom'" class="custom-inputs">
                  <div class="input-group">
                    <label>Min</label>
                    <input
                        type="number"
                        v-model.number="customMin"
                        min="1"
                        max="60"
                        @blur="saveCustomRange"
                    />
                  </div>
                  <div class="input-group">
                    <label>Max</label>
                    <input
                        type="number"
                        v-model.number="customMax"
                        min="5"
                        max="180"
                        @blur="saveCustomRange"
                    />
                  </div>
                  <div class="input-group">
                    <label>Step</label>
                    <input
                        type="number"
                        v-model.number="customStep"
                        min="1"
                        max="30"
                        @blur="saveCustomRange"
                    />
                  </div>
                </div>

                <p class="help-text">
                  Refresh page to apply changes
                </p>
              </div>
            </Transition>
          </section>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useTheme } from '../composables/useTheme'
import { useSounds } from '../composables/useSounds'
import { useStats } from '../composables/useStats'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const { currentTheme, setTheme } = useTheme()
const {
  timerSounds,
  meditationSounds,
  selectedTimerSound,
  selectedMeditationSound,
  playTimerSound,
  playMeditationSound,
  addTimerSound,
  addMeditationSound,
  removeTimerSound,
  removeMeditationSound,
  setTimerSound,
  setMeditationSound
} = useSounds()
const { sessions } = useStats()

const timerFileInput = ref<HTMLInputElement | null>(null)
const meditationFileInput = ref<HTMLInputElement | null>(null)
const importFileInput = ref<HTMLInputElement | null>(null)
const intervalScrollContainer = ref<HTMLElement | null>(null)
const vibrationEnabled = ref(localStorage.getItem('vibration-enabled') !== 'false')
const keepScreenOn = ref(localStorage.getItem('keep-screen-on') === 'true')
const intervalSettingsOpen = ref(false)
const intervalPreset = ref(localStorage.getItem('interval-preset') || 'mixed')
const customMin = ref(parseInt(localStorage.getItem('custom-interval-min') || '1'))
const customMax = ref(parseInt(localStorage.getItem('custom-interval-max') || '60'))
const customStep = ref(parseInt(localStorage.getItem('custom-interval-step') || '5'))

const intervalPresetOptions = [
  { value: '1min', label: '1 Minute Steps', description: '1, 2, 3, 4, 5... 60 min' },
  { value: '5min', label: '5 Minute Steps', description: '5, 10, 15, 20, 25... 60 min' },
  { value: 'mixed', label: 'Mixed (Default)', description: '1, 5, 10, 15, 20, 25, 30...' },
  { value: 'custom', label: 'Custom Range', description: 'Set min, max, and step' }
]

let intervalScrollTimeout: number | null = null

const customTimerSounds = computed(() =>
    timerSounds.value.filter(s => !s.id.startsWith('default-'))
)

const customMeditationSounds = computed(() =>
    meditationSounds.value.filter(s => !s.id.startsWith('default-'))
)

const close = () => {
  emit('close')
}

const handleBackdropClick = () => {
  close()
}

const handleTimerSoundChange = () => {
  setTimerSound(selectedTimerSound.value)
}

const handleMeditationSoundChange = () => {
  setMeditationSound(selectedMeditationSound.value)
}

const triggerTimerUpload = () => {
  timerFileInput.value?.click()
}

const triggerMeditationUpload = () => {
  meditationFileInput.value?.click()
}

const handleTimerFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    addTimerSound(file)
  }
}

const handleMeditationFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    addMeditationSound(file)
  }
}

const toggleVibration = () => {
  localStorage.setItem('vibration-enabled', vibrationEnabled.value.toString())
}

const toggleKeepScreenOn = () => {
  localStorage.setItem('keep-screen-on', keepScreenOn.value.toString())
}

const exportData = () => {
  if (sessions.value.length === 0) {
    alert('No data to export')
    return
  }

  const headers = ['Type', 'Duration (minutes)', 'Completed At']
  const rows = sessions.value.map(session => [
    session.type,
    session.duration,
    new Date(session.completedAt).toISOString()
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)

  link.setAttribute('href', url)
  link.setAttribute('download', `timer-sessions-${new Date().toISOString().split('T')[0]}.csv`)
  link.style.visibility = 'hidden'

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const triggerImport = () => {
  importFileInput.value?.click()
}

const handleImportFile = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (!file) return

  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const text = e.target?.result as string
      const lines = text.split('\n').filter(line => line.trim())

      if (lines.length < 2) {
        alert('Invalid CSV file')
        return
      }

      const imported = []
      for (let i = 1; i < lines.length; i++) {
        const [type, duration, completedAt] = lines[i].split(',')

        if (type && duration && completedAt) {
          imported.push({
            id: `imported-${Date.now()}-${i}`,
            type: type.trim() as 'timer' | 'meditation',
            duration: parseInt(duration.trim()),
            completedAt: new Date(completedAt.trim())
          })
        }
      }

      if (imported.length > 0) {
        const existingSessions = JSON.parse(localStorage.getItem('timer-sessions') || '[]')
        const merged = [...existingSessions, ...imported]
        localStorage.setItem('timer-sessions', JSON.stringify(merged))

        alert(`Successfully imported ${imported.length} sessions. Please refresh to see the data.`)
        close()
      } else {
        alert('No valid sessions found in CSV')
      }
    } catch (error) {
      alert('Error reading CSV file')
      console.error(error)
    }
  }

  reader.readAsText(file)
  target.value = ''
}

const toggleIntervalSettings = () => {
  intervalSettingsOpen.value = !intervalSettingsOpen.value
  if (intervalSettingsOpen.value) {
    setTimeout(() => {
      scrollToIntervalPreset(intervalPreset.value)
      if (intervalScrollContainer.value) {
        intervalScrollContainer.value.addEventListener('scroll', handleIntervalScroll)
      }
    }, 100)
  }
}

const scrollToIntervalPreset = (value: string) => {
  const index = intervalPresetOptions.findIndex(opt => opt.value === value)
  if (index !== -1 && intervalScrollContainer.value) {
    intervalScrollContainer.value.scrollTo({
      top: index * 80,
      behavior: 'smooth'
    })
  }
}

const handleIntervalScroll = () => {
  if (!intervalScrollContainer.value) return

  if (intervalScrollTimeout !== null) {
    clearTimeout(intervalScrollTimeout)
  }

  intervalScrollTimeout = window.setTimeout(() => {
    if (!intervalScrollContainer.value) return

    const scrollTop = intervalScrollContainer.value.scrollTop
    const index = Math.round(scrollTop / 80)
    const clampedIndex = Math.max(0, Math.min(index, intervalPresetOptions.length - 1))

    if (intervalPresetOptions[clampedIndex]) {
      const newValue = intervalPresetOptions[clampedIndex].value
      if (newValue !== intervalPreset.value) {
        intervalPreset.value = newValue
        saveIntervalPreset()
      }
      scrollToIntervalPreset(newValue)
    }
  }, 150)
}

const selectIntervalPreset = (value: string) => {
  intervalPreset.value = value
  saveIntervalPreset()
  scrollToIntervalPreset(value)
}

const saveIntervalPreset = () => {
  localStorage.setItem('interval-preset', intervalPreset.value)
}

const saveCustomRange = () => {
  localStorage.setItem('custom-interval-min', customMin.value.toString())
  localStorage.setItem('custom-interval-max', customMax.value.toString())
  localStorage.setItem('custom-interval-step', customStep.value.toString())
}
</script>

<style scoped>
.settings-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
}

.settings-panel {
  width: 100%;
  max-height: 85vh;
  background-color: var(--bg-color);
  border-top-left-radius: 24px;
  border-top-right-radius: 24px;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.2);
  overflow-y: auto;
  animation: slideUp 0.3s ease-out;
}

.settings-header {
  position: sticky;
  top: 0;
  background-color: var(--bg-color);
  padding: 1.5rem 1.5rem 1rem;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 10;
}

.settings-header h2 {
  font-size: 1.5rem;
  font-weight: 600;
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background-color: var(--hover-color);
  color: var(--text-color);
  font-size: 1.25rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s ease;
}

.close-btn:hover {
  background-color: var(--border-color);
}

.settings-content {
  padding: 1.5rem;
  padding-bottom: 6rem;
}

.settings-section {
  margin-bottom: 2rem;
}

.settings-section h3 {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 1rem;
  color: var(--secondary-color);
}

.theme-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.theme-option {
  padding: 1rem;
  background-color: var(--hover-color);
  border: 2px solid var(--border-color);
  border-radius: 12px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
}

.theme-option:hover {
  border-color: var(--primary-color);
}

.theme-option.active {
  background-color: var(--primary-color);
  border-color: var(--primary-color);
  color: white;
}

.theme-icon {
  font-size: 2rem;
}

.sound-selector {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.sound-selector select {
  flex: 1;
  padding: 0.75rem;
  background-color: var(--bg-color);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 1rem;
}

.btn-play {
  width: 48px;
  height: 48px;
  background-color: var(--primary-color);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.2s ease;
}

.btn-play:hover {
  opacity: 0.9;
}

.sound-upload {
  margin-bottom: 1rem;
}

.btn-upload {
  width: 100%;
  padding: 0.75rem;
  background-color: transparent;
  color: var(--primary-color);
  border: 1px dashed var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.95rem;
  transition: all 0.2s ease;
}

.btn-upload:hover {
  background-color: var(--hover-color);
  border-style: solid;
}

.custom-sounds {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.custom-sound-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  background-color: var(--hover-color);
  border-radius: 8px;
}

.custom-sound-item span {
  font-size: 0.9rem;
}

.btn-remove {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.1rem;
  padding: 0.25rem;
  opacity: 0.7;
  transition: opacity 0.2s ease;
}

.btn-remove:hover {
  opacity: 1;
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

.data-buttons {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.btn-data {
  width: 100%;
  padding: 0.875rem;
  background-color: var(--primary-color);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  transition: opacity 0.2s ease;
}

.btn-data:hover {
  opacity: 0.9;
}

.btn-data:first-child {
  background-color: var(--primary-color);
}

.btn-data:last-of-type {
  background-color: var(--secondary-color);
}

.data-info {
  font-size: 0.85rem;
  color: var(--secondary-color);
  line-height: 1.4;
  margin: 0;
}

.expandable-btn {
  width: 100%;
  padding: 1rem;
  background-color: var(--hover-color);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.95rem;
  font-weight: 500;
  transition: background-color 0.2s ease;
}

.expandable-btn:hover {
  background-color: var(--border-color);
}

.expand-icon {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--primary-color);
}

.expandable-content {
  margin-top: 1rem;
  overflow: hidden;
}

.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 800px;
}

.mini-picker-container {
  position: relative;
  height: 240px;
  overflow: hidden;
  background-color: var(--hover-color);
  border-radius: 12px;
  border: 1px solid var(--border-color);
  margin-bottom: 1rem;
}

.mini-picker-scroll {
  height: 100%;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.mini-picker-scroll::-webkit-scrollbar {
  display: none;
}

.mini-picker-spacer {
  height: 80px;
  flex-shrink: 0;
}

.mini-picker-item {
  height: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  padding: 0.5rem;
  color: var(--secondary-color);
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.mini-picker-item strong {
  font-size: 0.95rem;
  font-weight: 600;
}

.mini-picker-item span {
  font-size: 0.75rem;
}

.mini-picker-item.selected {
  color: var(--text-color);
}

.mini-picker-item.selected strong {
  font-size: 1.05rem;
}

.mini-picker-highlight {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 80px;
  transform: translateY(-50%);
  border-top: 2px solid var(--primary-color);
  border-bottom: 2px solid var(--primary-color);
  background-color: rgba(37, 99, 235, 0.05);
  pointer-events: none;
}

.custom-inputs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
  margin-bottom: 1rem;
  padding: 1rem;
  background-color: var(--hover-color);
  border-radius: 8px;
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.input-group label {
  font-size: 0.85rem;
  color: var(--secondary-color);
  font-weight: 600;
}

.input-group input[type="number"] {
  padding: 0.625rem;
  background-color: var(--bg-color);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 0.95rem;
  text-align: center;
}

.input-group input[type="number"]:focus {
  outline: none;
  border-color: var(--primary-color);
}

.help-text {
  font-size: 0.8rem;
  color: var(--secondary-color);
  font-style: italic;
  text-align: center;
  margin: 0;
}

.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.3s ease;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}

.settings-enter-active .settings-panel {
  animation: slideUp 0.3s ease-out;
}

.settings-leave-active .settings-panel {
  animation: slideDown 0.3s ease-in;
}

@keyframes slideUp {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}

@keyframes slideDown {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(100%);
  }
}

@media (max-width: 768px) {
  .settings-panel {
    max-height: 90vh;
  }
}
</style>