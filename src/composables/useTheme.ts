import { ref, watch, onMounted } from 'vue'

type Theme = 'day' | 'night'

const currentTheme = ref<Theme>('day')

export function useTheme() {
    const setTheme = (theme: Theme) => {
        currentTheme.value = theme
        document.documentElement.setAttribute('data-theme', theme)
        localStorage.setItem('theme', theme)
    }

    const toggleTheme = () => {
        const newTheme = currentTheme.value === 'day' ? 'night' : 'day'
        setTheme(newTheme)
    }

    const loadTheme = () => {
        const savedTheme = localStorage.getItem('theme') as Theme | null
        if (savedTheme) {
            setTheme(savedTheme)
        }
    }

    onMounted(() => {
        loadTheme()
    })

    watch(currentTheme, (newTheme) => {
        document.documentElement.setAttribute('data-theme', newTheme)
    })

    return {
        currentTheme,
        setTheme,
        toggleTheme,
        loadTheme
    }
}