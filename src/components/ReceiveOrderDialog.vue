<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { ApiError } from '../api/http';
import { receiveOrder } from '../api/repone';
import type { Order, QuantityLine } from '../api/types';
import AppDialog from './AppDialog.vue';
import Icon from '../ui/Icon.vue';

const props = defineProps<{ storeId: string; order: Order }>();
const emit = defineEmits<{ close: []; received: [order: Order] }>();

// One id per opened dialog: retrying after a network error does not apply the receipt twice.
const storageKey = `repone.receipt.attempt.${props.storeId}.${props.order.id}`;
type Attempt = { receiptId: string; lines: QuantityLine[] };
const attempt = ref<Attempt | null>(null);
try {
  const raw = sessionStorage.getItem(storageKey);
  if (raw) {
    const saved = JSON.parse(raw) as Attempt;
    if (!props.order.receipts.some(r => r.receiptId === saved.receiptId)) attempt.value = saved;
    else sessionStorage.removeItem(storageKey);
  }
} catch { /* unavailable */ }
function clearAttempt() {
  attempt.value = null;
  try { sessionStorage.removeItem(storageKey); } catch { /* unavailable */ }
}
const pendingLines = computed(() => props.order.lines.filter((line) => line.pendingQuantity > 0));
const quantities = reactive<Record<string, string>>(
  Object.fromEntries(props.order.lines.map((line) => [line.productId, String(line.pendingQuantity)])),
);
const saving = ref(false);
const error = ref<string | null>(null);

/** The steppers write into the same text field the owner can also type in. */
function nudge(productId: string, pending: number, delta: number) {
  const current = Number(quantities[productId] || 0);
  const base = Number.isFinite(current) ? current : 0;
  quantities[productId] = String(Math.min(pending, Math.max(0, Math.round(base) + delta)));
}

async function save() {
  if (saving.value) return;
  error.value = null;
  if (attempt.value) {
    await submitAttempt();
    return;
  }
  const lines: QuantityLine[] = [];
  for (const line of pendingLines.value) {
    const quantity = Number(quantities[line.productId] || 0);
    if (!Number.isInteger(quantity) || quantity < 0) {
      error.value = `Revise la cantidad de ${line.productName}: debe ser un número entero, sin negativos.`;
      return;
    }
    if (quantity > line.pendingQuantity) {
      error.value = `De ${line.productName} solo faltan ${line.pendingQuantity} unidades.`;
      return;
    }
    if (quantity > 0) lines.push({ productId: line.productId, quantity });
  }
  if (!lines.length) {
    error.value = 'Indique al menos un producto que haya llegado.';
    return;
  }
  attempt.value = { receiptId: crypto.randomUUID(), lines };
  try { sessionStorage.setItem(storageKey, JSON.stringify(attempt.value)); } catch { /* unavailable */ }
  await submitAttempt();
}
async function submitAttempt() {
  if (!attempt.value || saving.value) return;
  saving.value = true;
  try {
    const updated = await receiveOrder(props.storeId, props.order.id, attempt.value.receiptId, attempt.value.lines);
    clearAttempt();
    emit('received', updated);
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudo registrar la recepción.';
    if (e instanceof ApiError && [400, 409, 422].includes(e.status)) clearAttempt();
    else error.value += ' Reintente la misma recepción; no se enviará otra solicitud distinta.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppDialog title="Registrar lo que llegó" :busy="saving" wide @close="emit('close')">
    <p class="muted intro">
      Anote cuántas unidades recibió de cada producto. Si llegó menos de lo pedido, la diferencia queda pendiente y su
      stock sube solo con lo recibido cuando inventario confirma la operación.
    </p>
    <p v-if="attempt" class="muted" role="status">Recepción enviada sin respuesta definitiva. Reintente con las cantidades originales.</p>
    <form class="form" @submit.prevent="save">
      <ul class="lines">
        <li v-for="line in pendingLines" :key="line.productId">
          <div class="what">
            <strong>{{ line.productName }}</strong>
            <small>Faltan {{ line.pendingQuantity }}</small>
          </div>
          <div class="stepper">
            <button
              type="button"
              class="step"
              :aria-label="`Una unidad menos de ${line.productName}`"
              :disabled="!!attempt || saving || Number(quantities[line.productId] || 0) <= 0"
              @click="nudge(line.productId, line.pendingQuantity, -1)"
            >
              <Icon name="minus" :size="16" />
            </button>
            <label class="visually-hidden" :for="`received-${line.productId}`">Unidades recibidas de {{ line.productName }}</label>
            <input :id="`received-${line.productId}`" v-model="quantities[line.productId]" :disabled="!!attempt || saving" class="qty-input" inputmode="numeric" />
            <button
              type="button"
              class="step"
              :aria-label="`Una unidad más de ${line.productName}`"
              :disabled="!!attempt || saving || Number(quantities[line.productId] || 0) >= line.pendingQuantity"
              @click="nudge(line.productId, line.pendingQuantity, 1)"
            >
              <Icon name="plus" :size="16" />
            </button>
          </div>
        </li>
      </ul>
      <Transition name="reveal">
        <div v-if="error" class="error-box" role="alert">{{ error }}</div>
      </Transition>
      <div class="dialog-buttons">
        <button type="button" class="btn btn-ghost" @click="emit('close')">Cancelar</button>
        <button class="btn" type="submit" :disabled="saving">
          <span v-if="saving" class="spinner" aria-hidden="true"></span>
          <Icon v-else name="check" :size="18" />
          {{ saving ? 'Guardando…' : attempt ? 'Reintentar recepción' : 'Confirmar recepción' }}
        </button>
      </div>
    </form>
  </AppDialog>
</template>

<style scoped>
.intro { margin: 0; font-size: 15px; line-height: 1.5; max-width: 56ch; }
.form { display: grid; gap: 16px; }
.lines { list-style: none; margin: 0; padding: 0; display: grid; border-top: 1.5px solid var(--ink); }
.lines li {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 0;
  border-bottom: 1px solid var(--line);
}
.what { display: grid; gap: 2px; min-width: 0; }
.what strong { font-weight: 700; font-size: 16px; }
.what small { font-size: 14px; color: var(--ink-soft); font-weight: 600; }
.stepper { display: inline-flex; align-items: center; gap: 8px; flex: none; }
.step {
  display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%;
  border: 1.5px solid var(--ink); background: var(--paper); color: var(--ink);
  transition: background-color var(--duration-fast) ease, transform var(--duration-press) var(--ease-out);
}
.step:active:not(:disabled) { transform: scale(0.97); }
.step:disabled { opacity: 0.35; cursor: default; }
@media (hover: hover) and (pointer: fine) { .step:hover:not(:disabled) { background: var(--land-soft); } }
.qty-input {
  width: 64px; height: 44px; text-align: center; border: 2px solid var(--ink); background: var(--paper);
  border-radius: 48% 52% 46% 54% / 56% 46% 54% 44%; font-weight: 800; font-size: 17px; font-variant-numeric: tabular-nums;
  transition: box-shadow var(--duration-fast) ease;
}
.qty-input:focus { outline: none; box-shadow: 0 0 0 4px rgb(142 212 98 / 45%); }
@media (prefers-reduced-motion: reduce) { .step:active:not(:disabled) { transform: none; } }
</style>
