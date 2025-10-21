import { ref, computed } from 'vue'
import { useStats } from './useStats'
import { useSounds } from './useSounds'

export function useTimer(initialMinutes: number = 25, sessionType: 'timer' | 'meditation' = 'timer') {
    const { addSession } = useStats()
    const { playTimerSound, playMeditationSound } = useSounds()

    const totalSeconds = ref(initialMinutes * 60)
    const remainingSeconds = ref(totalSeconds.value)
    const isRunning = ref(false)
    let intervalId: number | null = null
    let wakeLock: any = null

    const minutes = computed(() => Math.floor(remainingSeconds.value / 60))
    const seconds = computed(() => remainingSeconds.value % 60)

    const formattedTime = computed(() => {
        const mins = minutes.value.toString().padStart(2, '0')
        const secs = seconds.value.toString().padStart(2, '0')
        return `${mins}:${secs}`
    })

    const requestWakeLock = async () => {
        const keepScreenOn = localStorage.getItem('keep-screen-on') === 'true'
        if (!keepScreenOn) return

        try {
            if ('wakeLock' in navigator) {
                wakeLock = await (navigator as any).wakeLock.request('screen')
            }
        } catch (err) {
            console.log('Wake Lock not supported or failed')
        }
    }

    const releaseWakeLock = () => {
        if (wakeLock) {
            wakeLock.release()
            wakeLock = null
        }
    }

    const vibrate = () => {
        const vibrationEnabled = localStorage.getItem('vibration-enabled') !== 'false'
        if (vibrationEnabled && 'vibrate' in navigator) {
            navigator.vibrate([200, 100, 200, 100, 200])
        }
    }

    const start = () => {
        if (isRunning.value) return

        isRunning.value = true
        requestWakeLock()

        intervalId = window.setInterval(() => {
            if (remainingSeconds.value > 0) {
                remainingSeconds.value--
            } else {
                pause()
                // Session completed
                const completedMinutes = Math.floor(totalSeconds.value / 60)
                addSession(sessionType, completedMinutes)

                // Play sound and vibrate
                if (sessionType === 'timer') {
                    playTimerSound()
                } else {
                    playMeditationSound()
                }
                vibrate()
            }
        }, 1000)
    }

    const pause = () => {
        if (intervalId !== null) {
            clearInterval(intervalId)
            intervalId = null
        }
        isRunning.value = false
        releaseWakeLock()
    }

    const reset = () => {
        pause()
        remainingSeconds.value = totalSeconds.value
    }

    const setDuration = (minutes: number) => {
        totalSeconds.value = minutes * 60
        remainingSeconds.value = totalSeconds.value
        pause()
    }

    return {
        minutes,
        seconds,
        formattedTime,
        isRunning,
        remainingSeconds,
        totalSeconds,
        start,
        pause,
        reset,
        setDuration
    }
}