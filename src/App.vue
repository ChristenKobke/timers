<template>
  <div id="app">
    <header class="app-header">
      <button
          class="settings-btn"
          @click="openSettings"
      >
        ⚙️
      </button>
    </header>

    <main>
      <router-view />
    </main>

    <nav class="app-nav-bottom">
      <router-link
          to="/"
          class="nav-link"
          active-class="active"
      >
        ⏱️<span>Timer</span>
      </router-link>
      <router-link
          to="/meditation"
          class="nav-link"
          active-class="active"
      >
        🧘<span>Meditation</span>
      </router-link>
      <router-link
          to="/stats"
          class="nav-link"
          active-class="active"
      >
        📊<span>Stats</span>
      </router-link>
    </nav>

    <SettingsOverlay :is-open="settingsOpen" @close="closeSettings" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import SettingsOverlay from './components/SettingsOverlay.vue'

const settingsOpen = ref(false)

const openSettings = () => {
  settingsOpen.value = true
}

const closeSettings = () => {
  settingsOpen.value = false
}
</script>

<style>
.settings-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: transparent;
  color: var(--text-color);
  border: 1px solid var(--border-color);
  cursor: pointer;
  font-size: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s ease;
}

.settings-btn:hover {
  background-color: var(--hover-color);
}
</style>