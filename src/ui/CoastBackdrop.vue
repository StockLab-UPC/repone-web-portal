<script setup lang="ts">
import { computed } from 'vue';
import { lobe } from './coast';

/** Coast for the screens outside the shell (sign in, workspace choice): land, pond and a coral cape. */
const land = computed(() =>
  lobe({ cx: 760, cy: 250, radii: [470, 400, 380, 420, 380, 340, 430, 470], turn: 0.2 }),
);
const pond = lobe({ cx: -80, cy: 790, radii: [210, 170, 190, 160, 200, 180, 170, 190], turn: 0.4 });
const cape = lobe({ cx: 1030, cy: 760, radii: [190, 150, 170, 160, 180, 150, 170, 160], turn: 0.1 });
</script>

<template>
  <svg class="backdrop-coast" viewBox="0 0 1000 800" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <path :d="land" fill="var(--land)" />
    <path :d="pond" fill="var(--pond)" />
    <path :d="cape" fill="var(--coral)" />
  </svg>
</template>

<style scoped>
.backdrop-coast { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; }
</style>
