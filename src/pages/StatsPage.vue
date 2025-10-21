<template>
  <div class="page-container">
    <h1>Statistics</h1>

    <div class="stats-summary">
      <div class="stat-card">
        <div class="stat-value">{{ totalSessions }}</div>
        <div class="stat-label">Total Sessions</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ totalMinutes }}</div>
        <div class="stat-label">Total Minutes</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ timerSessions }}</div>
        <div class="stat-label">Timer Sessions</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ meditationSessions }}</div>
        <div class="stat-label">Meditation Sessions</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ todaySessions }}</div>
        <div class="stat-label">Today</div>
      </div>
    </div>

    <div class="chart-container" v-if="chartData.length > 0">
      <h2>Last 7 Days</h2>
      <div ref="chartDiv" class="chart"></div>
    </div>

    <div class="sessions-list">
      <div class="sessions-header">
        <h2>Recent Sessions</h2>
        <button class="btn btn-secondary" @click="clearStats">Clear All</button>
      </div>

      <div v-if="recentSessions.length === 0" class="empty-state">
        No sessions recorded yet. Complete a timer or meditation session to see stats!
      </div>

      <div v-else class="session-items">
        <div
            v-for="session in recentSessions"
            :key="session.id"
            class="session-item"
        >
          <div class="session-info">
            <span class="session-type" :class="session.type">
              {{ session.type === 'timer' ? '⏱️ Timer' : '🧘 Meditation' }}
            </span>
            <span class="session-duration">{{ session.duration }} min</span>
            <span class="session-date">{{ formatDate(session.completedAt) }}</span>
          </div>
          <div class="session-actions">
            <button class="btn-icon" @click="editSession(session)" title="Edit">✏️</button>
            <button class="btn-icon" @click="deleteSession(session.id)" title="Delete">🗑️</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Modal -->
    <div v-if="editingSession" class="modal-overlay" @click="cancelEdit">
      <div class="modal" @click.stop>
        <h3>Edit Session</h3>
        <div class="form-group">
          <label>Type</label>
          <select v-model="editForm.type">
            <option value="timer">Timer</option>
            <option value="meditation">Meditation</option>
          </select>
        </div>
        <div class="form-group">
          <label>Duration (minutes)</label>
          <input v-model.number="editForm.duration" type="number" min="1" />
        </div>
        <div class="form-group">
          <label>Date & Time</label>
          <input v-model="editForm.completedAt" type="datetime-local" />
        </div>
        <div class="modal-actions">
          <button class="btn" @click="saveEdit">Save</button>
          <button class="btn btn-secondary" @click="cancelEdit">Cancel</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useStats } from '../composables/useStats'

const {
  sessions,
  totalSessions,
  totalMinutes,
  timerSessions,
  meditationSessions,
  todaySessions,
  recentSessions,
  clearStats: clearAllStats,
  deleteSession: removeSession,
  updateSession
} = useStats()

const chartDiv = ref<HTMLElement | null>(null)
const editingSession = ref<any>(null)
const editForm = ref({
  type: 'timer' as 'timer' | 'meditation',
  duration: 0,
  completedAt: ''
})

const chartData = computed(() => {
  const last7Days = []
  const today = new Date()

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    date.setHours(0, 0, 0, 0)

    const nextDay = new Date(date)
    nextDay.setDate(nextDay.getDate() + 1)

    const daySessions = sessions.value.filter(s => {
      const sessionDate = new Date(s.completedAt)
      return sessionDate >= date && sessionDate < nextDay
    })

    const timerMins = daySessions
        .filter(s => s.type === 'timer')
        .reduce((sum, s) => sum + s.duration, 0)

    const meditationMins = daySessions
        .filter(s => s.type === 'meditation')
        .reduce((sum, s) => sum + s.duration, 0)

    last7Days.push({
      date: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      timer: timerMins,
      meditation: meditationMins
    })
  }

  return last7Days
})

const formatDate = (date: Date) => {
  const d = new Date(date)
  return d.toLocaleString('en', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const editSession = (session: any) => {
  editingSession.value = session
  editForm.value = {
    type: session.type,
    duration: session.duration,
    completedAt: new Date(session.completedAt).toISOString().slice(0, 16)
  }
}

const saveEdit = () => {
  if (editingSession.value) {
    updateSession(editingSession.value.id, {
      type: editForm.value.type,
      duration: editForm.value.duration,
      completedAt: new Date(editForm.value.completedAt)
    })
    editingSession.value = null
  }
}

const cancelEdit = () => {
  editingSession.value = null
}

const deleteSession = (id: string) => {
  if (confirm('Delete this session?')) {
    removeSession(id)
  }
}

const clearStats = () => {
  if (confirm('Clear all statistics? This cannot be undone.')) {
    clearAllStats()
  }
}

const drawChart = () => {
  if (!chartDiv.value || chartData.value.length === 0) return

  const data = chartData.value
  const maxValue = Math.max(...data.map(d => d.timer + d.meditation))
  const chartHeight = 200
  const barWidth = 40
  const gap = 20
  const totalWidth = data.length * (barWidth * 2 + gap) + gap

  let svg = `<svg width="${totalWidth}" height="${chartHeight + 40}" xmlns="http://www.w3.org/2000/svg">`

  data.forEach((d, i) => {
    const x = gap + i * (barWidth * 2 + gap)
    const timerHeight = maxValue > 0 ? (d.timer / maxValue) * chartHeight : 0
    const meditationHeight = maxValue > 0 ? (d.meditation / maxValue) * chartHeight : 0

    svg += `<rect x="${x}" y="${chartHeight - timerHeight}" width="${barWidth}" height="${timerHeight}" fill="var(--primary-color)" />`
    svg += `<rect x="${x + barWidth}" y="${chartHeight - meditationHeight}" width="${barWidth}" height="${meditationHeight}" fill="var(--secondary-color)" />`
    svg += `<text x="${x + barWidth}" y="${chartHeight + 20}" text-anchor="middle" fill="var(--text-color)" font-size="12">${d.date}</text>`
  })

  svg += '</svg>'

  if (chartDiv.value) {
    chartDiv.value.innerHTML = svg
  }
}

onMounted(() => {
  drawChart()
})
</script>

<style scoped>
.stats-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 1rem;
  margin: 2rem 0;
  width: 100%;
  max-width: 800px;
}

.stat-card {
  padding: 1.5rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  text-align: center;
}

.stat-value {
  font-size: 2rem;
  font-weight: 600;
  color: var(--primary-color);
}

.stat-label {
  font-size: 0.875rem;
  color: var(--secondary-color);
  margin-top: 0.5rem;
}

.chart-container {
  width: 100%;
  max-width: 800px;
  margin: 2rem 0;
  padding: 1.5rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow-x: auto;
}

.chart-container h2 {
  margin-bottom: 1rem;
  font-size: 1.25rem;
}

.chart {
  min-height: 240px;
}

.sessions-list {
  width: 100%;
  max-width: 800px;
  margin: 2rem 0;
}

.sessions-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.sessions-header h2 {
  font-size: 1.25rem;
}

.empty-state {
  padding: 2rem;
  text-align: center;
  color: var(--secondary-color);
  border: 1px dashed var(--border-color);
  border-radius: 8px;
}

.session-items {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.session-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  transition: background-color 0.2s ease;
}

.session-item:hover {
  background-color: var(--hover-color);
}

.session-info {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.session-type {
  font-weight: 600;
  padding: 0.25rem 0.75rem;
  border-radius: 4px;
  font-size: 0.875rem;
}

.session-type.timer {
  background-color: var(--primary-color);
  color: white;
}

.session-type.meditation {
  background-color: var(--secondary-color);
  color: white;
}

.session-duration {
  font-weight: 500;
}

.session-date {
  color: var(--secondary-color);
  font-size: 0.875rem;
}

.session-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-icon {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.25rem;
  padding: 0.25rem;
  opacity: 0.7;
  transition: opacity 0.2s ease;
}

.btn-icon:hover {
  opacity: 1;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background-color: var(--bg-color);
  padding: 2rem;
  border-radius: 8px;
  width: 90%;
  max-width: 400px;
  border: 1px solid var(--border-color);
}

.modal h3 {
  margin-bottom: 1.5rem;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--secondary-color);
  font-size: 0.875rem;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 0.5rem;
  background-color: var(--bg-color);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  font-size: 1rem;
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 1.5rem;
}

.modal-actions .btn {
  flex: 1;
}

@media (max-width: 768px) {
  .stats-summary {
    grid-template-columns: repeat(2, 1fr);
  }

  .session-info {
    font-size: 0.875rem;
  }
}
</style>