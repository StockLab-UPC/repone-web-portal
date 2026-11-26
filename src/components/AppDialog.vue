<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import Icon from '../ui/Icon.vue';

const props = defineProps<{ title: string; wide?: boolean; busy?: boolean }>();
const emit = defineEmits<{ close: [] }>();

const panel = ref<HTMLElement | null>(null);
const titleId = `dialog-${Math.random().toString(36).slice(2, 9)}`;

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && !props.busy) emit('close');
}

function onBackdrop() {
  if (!props.busy) emit('close');
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown);
  await nextTick();
  panel.value?.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea, [data-autofocus]')?.focus();
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div class="backdrop" @click.self="onBackdrop">
    <section ref="panel" class="dialog-panel" :class="{ wide }" role="dialog" aria-modal="true" :aria-labelledby="titleId">
      <svg class="corner" viewBox="0 0 160 120" aria-hidden="true">
        <path d="M40 -20C70 8 62 34 92 44c30 10 52-6 78 10v-74z" />
      </svg>
      <header class="head">
        <h2 :id="titleId">{{ title }}</h2>
        <button type="button" class="btn btn-quiet btn-icon close" :disabled="busy" aria-label="Cerrar" @click="emit('close')">
          <Icon name="x" :size="18" />
        </button>
      </header>
      <slot />
    </section>
  </div>
</template>

<style scoped>
.dialog-panel { position: relative; isolation: isolate; }
/* A small piece of land in the corner: the dialog belongs to the same map. */
.corner { position: absolute; top: 0; right: 0; width: 160px; height: 120px; z-index: -1; pointer-events: none; }
.corner path { fill: var(--land); }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.head h2 { padding-top: 6px; max-width: 24ch; }
.close { flex: none; margin: -4px -8px 0 0; background: var(--paper); border-color: var(--ink); }
</style>
