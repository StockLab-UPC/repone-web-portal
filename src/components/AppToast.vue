<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';
import { currentToast, dismissToast } from './toast';

const DURATION_MS = 4000;

let timer: number | undefined;
let remaining = DURATION_MS;
let startedAt = 0;
let running = false;

function resume() {
  if (running || !currentToast.value) return;
  running = true;
  startedAt = Date.now();
  timer = window.setTimeout(() => {
    running = false;
    dismissToast();
  }, remaining);
}

function pause() {
  if (!running) return;
  running = false;
  window.clearTimeout(timer);
  remaining -= Date.now() - startedAt;
}

// A toast nobody could read does not count: the timer stops while the tab is hidden.
function onVisibilityChange() {
  if (document.hidden) pause();
  else resume();
}

watch(
  () => currentToast.value?.id,
  () => {
    pause();
    remaining = DURATION_MS;
    if (!document.hidden) resume();
  },
);

onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange));
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange);
  window.clearTimeout(timer);
});
</script>

<template>
  <div class="toaster" role="status" aria-live="polite">
    <Transition name="toast">
      <div v-if="currentToast" :key="currentToast.id" class="toast" @mouseenter="pause" @mouseleave="resume" @click="dismissToast">
        <span class="icon" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="16" height="16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </span>
        <div>
          <strong>{{ currentToast.title }}</strong>
          <p v-if="currentToast.description">{{ currentToast.description }}</p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.toaster { position: fixed; right: 24px; bottom: 24px; z-index: 50; pointer-events: none; }
.toast {
  pointer-events: auto; position: relative; display: flex; gap: 12px; align-items: flex-start;
  width: min(380px, calc(100vw - 32px)); padding: 12px 20px 12px 12px; border-radius: 999px; align-items: center;
  background: var(--ink); color: var(--water); box-shadow: 0 16px 36px rgb(44 46 42 / 26%);
}
.toast strong { font-size: 15px; font-weight: 800; }
.toast p { margin: 1px 0 0; font-size: 13.5px; line-height: 1.4; color: rgb(245 241 228 / 78%); }
.icon {
  flex: none; display: grid; place-items: center; width: 34px; height: 34px;
  border-radius: 50%; background: var(--land); color: var(--ink);
}

/* Transitions, not keyframes: a second toast can retarget the first one mid-flight. */
.toast-enter-active { transition: transform 400ms ease, opacity 400ms ease; }
.toast-leave-active {
  position: absolute; right: 0; bottom: 0;
  transition: transform var(--duration-base) var(--ease-out), opacity var(--duration-base) var(--ease-out);
}
.toast-enter-from { transform: translateY(100%); opacity: 0; }
.toast-leave-to { transform: translateY(8px); opacity: 0; }

@media (max-width: 900px) { .toaster { right: 16px; bottom: 96px; } }
@media (prefers-reduced-motion: reduce) {
  .toast-enter-from, .toast-leave-to { transform: none; }
}
</style>
