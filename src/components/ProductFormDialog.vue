<script setup lang="ts">
import { reactive, ref } from 'vue';
import { ApiError } from '../api/http';
import { registerProduct } from '../api/repone';
import type { Product } from '../api/types';
import Icon from '../ui/Icon.vue';
import AppDialog from './AppDialog.vue';

const props = defineProps<{ storeId: string }>();
const emit = defineEmits<{ close: []; created: [product: Product] }>();

const form = reactive({ name: '', sku: '', barcode: '', price: '', initialStock: '', reorderPoint: '' });
const saving = ref(false);
const error = ref<string | null>(null);

async function save() {
  error.value = null;
  const price = Number(form.price);
  const initialStock = Number(form.initialStock);
  const reorderPoint = Number(form.reorderPoint);
  if (!(price >= 0) || !Number.isInteger(initialStock) || initialStock < 0 || !Number.isInteger(reorderPoint) || reorderPoint < 0) {
    error.value = 'Revise el precio y las cantidades: no pueden ser negativos y las cantidades van sin decimales.';
    return;
  }
  saving.value = true;
  try {
    const product = await registerProduct(props.storeId, {
      name: form.name,
      sku: form.sku,
      barcode: form.barcode,
      price,
      initialStock,
      reorderPoint,
    });
    emit('created', product);
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudo guardar el producto.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppDialog title="Nuevo producto" :busy="saving" @close="emit('close')">
    <form class="form-grid" @submit.prevent="save">
      <label class="field wide">Nombre<input v-model="form.name" required maxlength="150" placeholder="Leche Gloria 400g" /></label>
      <label class="field">Código (SKU)<input v-model="form.sku" required maxlength="60" placeholder="LG-400" /></label>
      <label class="field">Código de barras<input v-model="form.barcode" maxlength="80" placeholder="Opcional" /></label>
      <label class="field">Precio de venta (S/)<input v-model="form.price" required inputmode="decimal" placeholder="4.20" /></label>
      <label class="field">Stock inicial<input v-model="form.initialStock" required inputmode="numeric" placeholder="24" /></label>
      <label class="field wide">
        Avisarme cuando queden
        <input v-model="form.reorderPoint" required inputmode="numeric" placeholder="6" />
        <small>Cuando el stock llegue a este número, el producto aparece como «bajo» y Repone le avisa.</small>
      </label>
      <Transition name="reveal">
        <div v-if="error" class="error-box wide" role="alert">{{ error }}</div>
      </Transition>
      <div class="dialog-buttons wide">
        <button type="button" class="btn btn-ghost" :disabled="saving" @click="emit('close')">Cancelar</button>
        <button class="btn save" type="submit" :disabled="saving">
          <span v-if="saving" class="spinner" aria-hidden="true"></span>
          {{ saving ? 'Guardando…' : 'Guardar producto' }}
          <span v-if="!saving" class="chip-dot"><Icon name="check" :size="16" /></span>
        </button>
      </div>
    </form>
  </AppDialog>
</template>

<style scoped>
.save { min-width: 190px; }
</style>
