<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { ApiError } from '../api/http';
import { importProducts } from '../api/repone';
import type { ImportResult } from '../api/types';
import { plural } from '../utils/format';
import Icon from '../ui/Icon.vue';
import AppDialog from './AppDialog.vue';

const props = defineProps<{ storeId: string }>();
const emit = defineEmits<{ close: []; imported: [result: ImportResult] }>();

const COLUMNS = ['nombre', 'sku', 'codigo_barras', 'precio', 'stock_inicial', 'punto_reorden'];
const file = ref<File | null>(null);
const uploading = ref(false);
const error = ref<ApiError | null>(null);
const result = ref<ImportResult | null>(null);

const template = URL.createObjectURL(
  new Blob([`${COLUMNS.join(',')}\nLeche Gloria 400g,LG-400,7751271001234,4.20,24,6\n`], {
    type: 'text/csv;charset=utf-8',
  }),
);
onBeforeUnmount(() => URL.revokeObjectURL(template));

function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  file.value = input.files?.[0] ?? null;
  result.value = null;
  error.value = null;
}

async function upload() {
  if (!file.value) return;
  uploading.value = true;
  error.value = null;
  try {
    result.value = await importProducts(props.storeId, file.value);
    if (result.value.created > 0) emit('imported', result.value);
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    uploading.value = false;
  }
}
</script>

<template>
  <AppDialog title="Cargar productos desde Excel" :busy="uploading" wide @close="emit('close')">
    <div class="intro">
      <p class="muted">
        Un archivo .xlsx o .csv con un producto por fila. La primera fila lleva estos nombres de columna; las filas
        correctas se registran aunque otras tengan errores.
      </p>
      <ul class="columns" aria-label="Columnas del archivo">
        <li v-for="column in COLUMNS" :key="column">{{ column }}</li>
      </ul>
      <a class="btn btn-ghost btn-sm" :href="template" download="plantilla-productos.csv">
        <Icon name="download" :size="16" /> Descargar plantilla
      </a>
    </div>
    <form class="upload" @submit.prevent="upload">
      <label class="drop" :class="{ chosen: file }">
        <span class="drop-icon"><Icon :name="file ? 'file' : 'upload'" :size="22" /></span>
        <span class="drop-text">
          <strong>{{ file ? file.name : 'Elija el archivo' }}</strong>
          <small>{{ file ? 'Listo para cargar. Puede elegir otro.' : 'Excel (.xlsx) o CSV (.csv)' }}</small>
        </span>
        <input
          class="visually-hidden"
          type="file"
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          required
          @change="onFile"
        />
      </label>
      <Transition name="reveal">
        <div v-if="error" class="error-box" role="alert">
          {{ error.message }}
          <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
        </div>
      </Transition>
      <Transition name="reveal">
        <div v-if="result" class="result" role="status">
          <p class="result-line">
            <span class="badge ok"><Icon name="check" :size="14" /> {{ plural(result.created, 'producto registrado', 'productos registrados') }}</span>
            <span class="muted">de {{ plural(result.processed, 'fila', 'filas') }}</span>
            <span v-if="result.failed" class="badge low">{{ plural(result.failed, 'fila', 'filas') }} con errores</span>
          </p>
          <div v-if="result.errors.length" class="card table-wrap">
            <table class="data-table">
              <thead>
                <tr><th class="num">Fila</th><th>Qué pasó</th></tr>
              </thead>
              <tbody>
                <tr v-for="rowError in result.errors" :key="`${rowError.row}-${rowError.message}`">
                  <td class="num">{{ rowError.row }}</td>
                  <td class="wrap">{{ rowError.message }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Transition>
      <div class="dialog-buttons">
        <button type="button" class="btn btn-ghost" :disabled="uploading" @click="emit('close')">{{ result ? 'Cerrar' : 'Cancelar' }}</button>
        <button class="btn" type="submit" :disabled="uploading || !file">
          <span v-if="uploading" class="spinner" aria-hidden="true"></span>
          {{ uploading ? 'Cargando…' : 'Cargar archivo' }}
          <span v-if="!uploading" class="chip-dot"><Icon name="upload" :size="16" /></span>
        </button>
      </div>
    </form>
  </AppDialog>
</template>

<style scoped>
.intro { display: grid; gap: 12px; justify-items: start; }
.intro p { margin: 0; font-size: 15px; line-height: 1.5; max-width: 60ch; }
.columns { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.columns li {
  font-size: 13px; font-weight: 700; padding: 3px 11px; border-radius: 999px;
  background: var(--water-deep); color: var(--ink);
}
.upload { display: grid; gap: 14px; }
/* The file picker as one wide capsule: the whole surface is the target. */
.drop {
  display: flex; align-items: center; gap: 14px; min-height: 72px; padding: 12px 18px 12px 12px; cursor: pointer;
  border: 1.5px dashed var(--ink); border-radius: 999px; background: var(--water);
  transition: background-color var(--duration-fast) ease, transform var(--duration-press) var(--ease-out);
}
.drop:active { transform: scale(0.99); }
.drop.chosen { border-style: solid; background: var(--land-soft); }
.drop:focus-within { box-shadow: var(--focus); }
.drop-icon { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--land); flex: none; }
.drop-text { display: grid; gap: 2px; min-width: 0; }
.drop-text strong { font-size: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.drop-text small { color: var(--ink-soft); font-size: 13px; }
@media (hover: hover) and (pointer: fine) {
  .drop:not(.chosen):hover { background: var(--water-deep); }
}
.result { display: grid; gap: 12px; font-size: 15px; }
.result-line { margin: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.table-wrap { max-height: 240px; overflow: auto; }
@media (prefers-reduced-motion: reduce) { .drop:active { transform: none; } }
</style>
