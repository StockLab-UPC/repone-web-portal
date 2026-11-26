<script setup lang="ts">
import { ref } from 'vue';
import { ApiError } from '../api/http';
import { assignProductSupplier } from '../api/repone';
import type { Product, Supplier } from '../api/types';
import Icon from '../ui/Icon.vue';
import AppDialog from './AppDialog.vue';

const props = defineProps<{ storeId: string; product: Product; suppliers: Supplier[] }>();
const emit = defineEmits<{ close: []; assigned: [product: Product] }>();

const supplierId = ref(props.product.supplierId ?? props.suppliers[0]?.id ?? '');
const saving = ref(false);
const error = ref<ApiError | null>(null);

async function save() {
  saving.value = true;
  error.value = null;
  try {
    emit('assigned', await assignProductSupplier(props.storeId, props.product.id, supplierId.value));
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppDialog title="Proveedor del producto" :busy="saving" @close="emit('close')">
    <p class="intro">Los pedidos de <strong>{{ product.name }}</strong> se armarán para este proveedor.</p>
    <p v-if="!suppliers.length" class="intro muted">
      Todavía no tiene proveedores. <RouterLink class="link" to="/suppliers">Registre uno</RouterLink> y vuelva aquí.
    </p>
    <form v-else class="form" @submit.prevent="save">
      <fieldset class="options">
        <legend class="visually-hidden">Proveedor</legend>
        <label v-for="supplier in suppliers" :key="supplier.id" class="option" :class="{ picked: supplierId === supplier.id }">
          <input v-model="supplierId" class="visually-hidden" type="radio" name="supplier" :value="supplier.id" required />
          <span class="dot" aria-hidden="true"><Icon v-if="supplierId === supplier.id" name="check" :size="14" /></span>
          <span class="who">
            <strong>{{ supplier.name }}</strong>
            <small>{{ supplier.contact || 'Sin contacto registrado' }}</small>
          </span>
          <span class="badge" :class="supplier.registered ? 'brand' : 'whatsapp'">
            {{ supplier.registered ? 'En Repone' : 'Por WhatsApp' }}
          </span>
        </label>
      </fieldset>
      <Transition name="reveal">
        <div v-if="error" class="error-box" role="alert">{{ error.message }}</div>
      </Transition>
      <div class="dialog-buttons">
        <button type="button" class="btn btn-ghost" :disabled="saving" @click="emit('close')">Cancelar</button>
        <button class="btn" type="submit" :disabled="saving || !supplierId">
          <span v-if="saving" class="spinner" aria-hidden="true"></span>
          {{ saving ? 'Guardando…' : 'Guardar' }}
          <span v-if="!saving" class="chip-dot"><Icon name="check" :size="16" /></span>
        </button>
      </div>
    </form>
  </AppDialog>
</template>

<style scoped>
.intro { margin: 0; font-size: 15px; line-height: 1.5; }
.form { display: grid; gap: 14px; }
.options { border: 0; margin: 0; padding: 0; display: grid; gap: 8px; }
.option {
  display: flex; align-items: center; gap: 12px; padding: 10px 14px 10px 10px; cursor: pointer;
  border: 1.5px solid var(--line-strong); border-radius: 999px; background: var(--paper);
  transition: background-color var(--duration-fast) ease, border-color var(--duration-fast) ease,
    transform var(--duration-press) var(--ease-out);
}
.option:active { transform: scale(0.99); }
.option.picked { border-color: var(--ink); background: var(--land-soft); }
.option:focus-within { box-shadow: var(--focus); }
.dot {
  display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; flex: none;
  border: 1.5px solid var(--ink); background: var(--paper);
}
.option.picked .dot { background: var(--ink); color: var(--water); }
.who { display: grid; gap: 1px; flex: 1; min-width: 0; }
.who strong { font-size: 15px; }
.who small { font-size: 13px; color: var(--ink-soft); }
.badge.whatsapp { background: var(--sun); }
@media (hover: hover) and (pointer: fine) {
  .option:not(.picked):hover { border-color: var(--ink); }
}
@media (max-width: 520px) {
  .option { border-radius: 24px; flex-wrap: wrap; }
}
@media (prefers-reduced-motion: reduce) { .option:active { transform: none; } }
</style>
