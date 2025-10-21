import { computed } from 'vue'

export function useDurationIntervals() {
    const preset = computed(() => localStorage.getItem('interval-preset') || 'mixed')

    const generateIntervals = () => {
        const presetValue = preset.value

        if (presetValue === '1min') {
            // 1 minute steps: 1-60
            return Array.from({ length: 60 }, (_, i) => ({
                value: i + 1,
                label: `${i + 1} ${i + 1 === 1 ? 'minute' : 'minutes'}`
            }))
        }

        if (presetValue === '5min') {
            // 5 minute steps: 5, 10, 15... 60
            return Array.from({ length: 12 }, (_, i) => ({
                value: (i + 1) * 5,
                label: `${(i + 1) * 5} minutes`
            }))
        }

        if (presetValue === 'custom') {
            const min = parseInt(localStorage.getItem('custom-interval-min') || '1')
            const max = parseInt(localStorage.getItem('custom-interval-max') || '60')
            const step = parseInt(localStorage.getItem('custom-interval-step') || '5')

            const intervals = []
            for (let i = min; i <= max; i += step) {
                intervals.push({
                    value: i,
                    label: `${i} ${i === 1 ? 'minute' : 'minutes'}`
                })
            }
            return intervals
        }

        // Default: mixed
        return [
            { value: 1, label: '1 minute' },
            { value: 5, label: '5 minutes' },
            { value: 10, label: '10 minutes' },
            { value: 15, label: '15 minutes' },
            { value: 20, label: '20 minutes' },
            { value: 25, label: '25 minutes' },
            { value: 30, label: '30 minutes' },
            { value: 35, label: '35 minutes' },
            { value: 40, label: '40 minutes' },
            { value: 45, label: '45 minutes' },
            { value: 50, label: '50 minutes' },
            { value: 55, label: '55 minutes' },
            { value: 60, label: '60 minutes' }
        ]
    }

    return {
        durationOptions: computed(() => generateIntervals())
    }
}