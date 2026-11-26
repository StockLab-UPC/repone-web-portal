<script setup lang="ts">
import { computed } from 'vue';

/** Icons drawn for Repone: 24px grid, 2px rounded stroke, one weight everywhere. */
const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const PATHS = {
  home: 'M3.5 11 12 4l8.5 7v9h-6v-6h-5v6h-6z',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  cart: `M3 4h3l2.2 11h10l2-8H7.2${circle(9.5, 19, 1.4)}${circle(17, 19, 1.4)}`,
  truck: `M3 6h11v10H3zM14 9h4l3 3.5V16h-7${circle(7, 18, 1.8)}${circle(17, 18, 1.8)}`,
  users: `${circle(9, 8, 3.5)}M3 20c0-4 2.7-6 6-6s6 2 6 6M16 4.6c1.7.5 3 2 3 3.6s-1.3 3.1-3 3.6M18 14.6c1.9.8 3 2.7 3 5.4`,
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1.5 2.5h5L16 13h5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M5 12.5l5 5 9-10',
  x: 'M6 6l12 12M18 6 6 18',
  search: `${circle(11, 11, 6.5)}M16 16l4.5 4.5`,
  upload: 'M12 15V4M7 9l5-5 5 5M4 15v5h16v-5',
  download: 'M12 4v11M7 10l5 5 5-5M4 20h16',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4',
  logout: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  swap: 'M7 7h12M15 3l4 4-4 4M17 17H5M9 13l-4 4 4 4',
  send: 'M4 12 20 4l-6 16-3-7z',
  chat: 'M4 19l1.5-4A7.5 7 0 1 1 8.2 17.2z',
  calendar: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v4M16 3v4',
  alert: 'M12 4l9 15H3zM12 10v4M12 16.6v.4',
  trend: 'M3 7l7 7 4-4 7 7M15 17h6v-6',
  tag: `M4 4h7l9 9-7 7-9-9z${circle(8, 8, 1.3)}`,
  sliders: `M4 7h10M18 7h2M4 17h4M12 17h8${circle(16, 7, 2)}${circle(10, 17, 2)}`,
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  chevron: 'M6 9l6 6 6-6',
  store: 'M4 9l1.5-5h13L20 9M4 9h16v11H4zM9 20v-6h6v6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  pencil: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  clock: `${circle(12, 12, 8)}M12 8v4l3 2`,
  filter: 'M4 5h16l-6 7v6l-4 2v-8z',
  info: `${circle(12, 12, 8.5)}M12 11v5M12 8v.4`,
  receive: 'M4 13h4l2 3h4l2-3h4M4 13l2.5-8h11l2.5 8v6H4zM12 4v7M9 8l3 3 3-3',
} as const;

export type IconName = keyof typeof PATHS;

const props = withDefaults(defineProps<{ name: IconName; size?: number }>(), { size: 20 });
const d = computed(() => PATHS[props.name]);
</script>

<template>
  <svg
    class="icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path :d="d" />
  </svg>
</template>

<style scoped>
.icon { flex: none; display: block; }
</style>
