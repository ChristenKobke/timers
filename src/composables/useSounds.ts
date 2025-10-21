import { ref } from 'vue'

interface Sound {
    id: string
    name: string
    file: File | null
    url: string | null
}

const timerSounds = ref<Sound[]>([
    { id: 'default-timer', name: 'Default Beep', file: null, url: null }
])

const meditationSounds = ref<Sound[]>([
    { id: 'default-bell', name: 'Default Bell', file: null, url: null }
])

const selectedTimerSound = ref<string>('default-timer')
const selectedMeditationSound = ref<string>('default-bell')

// Auto-load sounds from assets folder
const loadDefaultSounds = async () => {
    // Import all sounds from timer folder
    const timerSoundModules = import.meta.glob('/src/assets/sounds/timer/*.(mp3|wav|ogg|m4a)', { eager: true })

    for (const path in timerSoundModules) {
        const module = timerSoundModules[path] as { default: string }
        const fileName = path.split('/').pop()?.replace(/\.(mp3|wav|ogg|m4a)$/i, '') || 'Unknown'

        timerSounds.value.push({
            id: `preset-timer-${fileName}`,
            name: fileName.replace(/-|_/g, ' '),
            file: null,
            url: module.default
        })
    }

    // Import all sounds from meditation folder
    const meditationSoundModules = import.meta.glob('/src/assets/sounds/meditation/*.(mp3|wav|ogg|m4a)', { eager: true })

    for (const path in meditationSoundModules) {
        const module = meditationSoundModules[path] as { default: string }
        const fileName = path.split('/').pop()?.replace(/\.(mp3|wav|ogg|m4a)$/i, '') || 'Unknown'

        meditationSounds.value.push({
            id: `preset-meditation-${fileName}`,
            name: fileName.replace(/-|_/g, ' '),
            file: null,
            url: module.default
        })
    }
}

const loadSettings = () => {
    const timerSound = localStorage.getItem('selected-timer-sound')
    const meditationSound = localStorage.getItem('selected-meditation-sound')
    const savedTimerSounds = localStorage.getItem('timer-sounds')
    const savedMeditationSounds = localStorage.getItem('meditation-sounds')

    if (timerSound) selectedTimerSound.value = timerSound
    if (meditationSound) selectedMeditationSound.value = meditationSound

    if (savedTimerSounds) {
        try {
            const parsed = JSON.parse(savedTimerSounds)
            timerSounds.value = [...timerSounds.value, ...parsed]
        } catch (e) {
            console.error('Failed to load timer sounds')
        }
    }

    if (savedMeditationSounds) {
        try {
            const parsed = JSON.parse(savedMeditationSounds)
            meditationSounds.value = [...meditationSounds.value, ...parsed]
        } catch (e) {
            console.error('Failed to load meditation sounds')
        }
    }
}

const saveSettings = () => {
    localStorage.setItem('selected-timer-sound', selectedTimerSound.value)
    localStorage.setItem('selected-meditation-sound', selectedMeditationSound.value)

    const customTimerSounds = timerSounds.value.filter(s => !s.id.startsWith('default-') && !s.id.startsWith('preset-'))
    const customMeditationSounds = meditationSounds.value.filter(s => !s.id.startsWith('default-') && !s.id.startsWith('preset-'))

    localStorage.setItem('timer-sounds', JSON.stringify(customTimerSounds))
    localStorage.setItem('meditation-sounds', JSON.stringify(customMeditationSounds))
}

export function useSounds() {
    const playDefaultBeep = () => {
        const audioContext = new AudioContext()
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()

        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)

        oscillator.frequency.value = 800
        oscillator.type = 'sine'

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)

        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.3)
    }

    const playDefaultBell = () => {
        const audioContext = new AudioContext()
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()

        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)

        oscillator.frequency.value = 528
        oscillator.type = 'sine'

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1)

        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 1)
    }

    const playTimerSound = () => {
        const sound = timerSounds.value.find(s => s.id === selectedTimerSound.value)

        if (!sound || sound.id === 'default-timer') {
            playDefaultBeep()
            return
        }

        if (sound.url) {
            const audio = new Audio(sound.url)
            audio.play().catch(e => console.error('Failed to play sound', e))
        }
    }

    const playMeditationSound = () => {
        const sound = meditationSounds.value.find(s => s.id === selectedMeditationSound.value)

        if (!sound || sound.id === 'default-bell') {
            playDefaultBell()
            return
        }

        if (sound.url) {
            const audio = new Audio(sound.url)
            audio.play().catch(e => console.error('Failed to play sound', e))
        }
    }

    const addTimerSound = async (file: File) => {
        const url = URL.createObjectURL(file)
        const sound: Sound = {
            id: `timer-${Date.now()}`,
            name: file.name.replace(/\.(mp3|wav|ogg|m4a)$/i, ''),
            file: null,
            url
        }

        timerSounds.value.push(sound)
        saveSettings()
    }

    const addMeditationSound = async (file: File) => {
        const url = URL.createObjectURL(file)
        const sound: Sound = {
            id: `meditation-${Date.now()}`,
            name: file.name.replace(/\.(mp3|wav|ogg|m4a)$/i, ''),
            file: null,
            url
        }

        meditationSounds.value.push(sound)
        saveSettings()
    }

    const removeTimerSound = (id: string) => {
        // Don't allow removing default or preset sounds
        if (id.startsWith('default-') || id.startsWith('preset-')) return

        timerSounds.value = timerSounds.value.filter(s => s.id !== id)
        if (selectedTimerSound.value === id) {
            selectedTimerSound.value = 'default-timer'
        }
        saveSettings()
    }

    const removeMeditationSound = (id: string) => {
        // Don't allow removing default or preset sounds
        if (id.startsWith('default-') || id.startsWith('preset-')) return

        meditationSounds.value = meditationSounds.value.filter(s => s.id !== id)
        if (selectedMeditationSound.value === id) {
            selectedMeditationSound.value = 'default-bell'
        }
        saveSettings()
    }

    const setTimerSound = (id: string) => {
        selectedTimerSound.value = id
        saveSettings()
    }

    const setMeditationSound = (id: string) => {
        selectedMeditationSound.value = id
        saveSettings()
    }

    // Initialize
    loadDefaultSounds()
    loadSettings()

    return {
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
    }
}