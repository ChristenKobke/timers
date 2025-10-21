import { ref, computed } from 'vue'

interface Session {
    id: string
    type: 'timer' | 'meditation'
    duration: number
    completedAt: Date
}

const sessions = ref<Session[]>([])

const loadSessions = () => {
    const stored = localStorage.getItem('timer-sessions')
    if (stored) {
        const parsed = JSON.parse(stored)
        sessions.value = parsed.map((s: any) => ({
            ...s,
            completedAt: new Date(s.completedAt)
        }))
    }
}

const saveSessions = () => {
    localStorage.setItem('timer-sessions', JSON.stringify(sessions.value))
}

export function useStats() {
    const addSession = (type: 'timer' | 'meditation', duration: number) => {
        const session: Session = {
            id: Date.now().toString(),
            type,
            duration,
            completedAt: new Date()
        }
        sessions.value.unshift(session)
        saveSessions()
    }

    const updateSession = (id: string, updates: Partial<Omit<Session, 'id'>>) => {
        const index = sessions.value.findIndex(s => s.id === id)
        if (index !== -1) {
            sessions.value[index] = {
                ...sessions.value[index],
                ...updates
            }
            saveSessions()
        }
    }

    const deleteSession = (id: string) => {
        sessions.value = sessions.value.filter(s => s.id !== id)
        saveSessions()
    }

    const clearStats = () => {
        sessions.value = []
        localStorage.removeItem('timer-sessions')
    }

    const totalSessions = computed(() => sessions.value.length)

    const totalMinutes = computed(() => {
        return sessions.value.reduce((sum, s) => sum + s.duration, 0)
    })

    const timerSessions = computed(() =>
        sessions.value.filter(s => s.type === 'timer').length
    )

    const meditationSessions = computed(() =>
        sessions.value.filter(s => s.type === 'meditation').length
    )

    const todaySessions = computed(() => {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        return sessions.value.filter(s => {
            const sessionDate = new Date(s.completedAt)
            sessionDate.setHours(0, 0, 0, 0)
            return sessionDate.getTime() === today.getTime()
        }).length
    })

    const recentSessions = computed(() => sessions.value.slice(0, 20))

    loadSessions()

    return {
        sessions,
        addSession,
        updateSession,
        deleteSession,
        clearStats,
        totalSessions,
        totalMinutes,
        timerSessions,
        meditationSessions,
        todaySessions,
        recentSessions
    }
}