<script setup lang="ts">
import { ref } from 'vue';
import { ApiError } from '../api/http';
import { registerLot } from '../api/repone';
import type { Lot, Product } from '../api/types';
import { limaToday } from '../utils/format';
import Icon from '../ui/Icon.vue';
import AppDialog from './AppDialog.vue';

const props = defineProps<{ storeId: string; product: Product }>();
const emit = defineEmits<{ close: []; registered: [lot: Lot] }>();

const today = limaToday();
const expiresOn = ref('');
const quantity = ref(String(props.product.quantity || ''));
const saving = ref(false);
const error = ref<string | null>(null);

async function save() {
  error.value = null;
  const units = Number(quantity.value);
  if (!Number.isInteger(units) || units <= 0) {
    error.value = 'La cantidad debe ser un número entero mayor que cero.';
    return;
  }
  saving.value = true;
  try {
    emit('registered', await registerLot(props.storeId, props.product.id, { expiresOn: expiresOn.value, quantity: units }));
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudo registrar el lote.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppDialog title="Registrar lote con vencimiento" :busy="saving" @close="emit('close')">
    <p class="intro">
      Cuántas unidades de <strong>{{ product.name }}</strong> vencen en la misma fecha. Repone le avisará cuando
      falten menos de 30 días.
    </p>
    <form class="form-grid" @submit.prevent="save">
      <label class="field">Fecha de vencimiento<input v-model="expiresOn" type="date" :min="today" required /></label>
      <label class="field">
        Unidades
        <input v-model="quantity" inputmode="numeric" required />
        <small>En stock: {{ product.quantity }}</small>
      </label>
      <Transition name="reveal">
        <div v-if="error" class="error-box wide" role="alert">{{ error }}</div>
      </Transition>
      <div class="dialog-buttons wide">
        <button type="button" class="btn btn-ghost" :disabled="saving" @click="emit('close')">Cancelar</button>
        <button class="btn" type="submit" :disabled="saving">
          <span v-if="saving" class="spinner" aria-hidden="true"></span>
          {{ saving ? 'Guardando…' : 'Registrar lote' }}
          <span v-if="!saving" class="chip-dot"><Icon name="calendar" :size="16" /></span>
        </button>
      </div>
    </form>
  </AppDialog>
</template>

<style scoped>
.intro { margin: 0; font-size: 15px; line-height: 1.5; max-width: 52ch; }
</style>
