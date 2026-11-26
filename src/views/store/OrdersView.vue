<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ApiError } from '../../api/http';
import { listOrders } from '../../api/repone';
import type { OrderStatus, OrderSummary } from '../../api/types';
import { session } from '../../session/session';
import { dateTime, money, plural } from '../../utils/format';
import { ORDER_STATUSES, orderStatusLabel } from '../../utils/orders';
import Icon from '../../ui/Icon.vue';

// Status capsules: colour and line form together. Sun with a dashed line is still to do, pond blue
// is on its way, land green arrived, a struck outline was cancelled.
const orderBadge: Record<OrderStatus, string> = {
  DRAFT: 'pending',
  SENT: 'brand',
  ACCEPTED: 'brand',
  PARTIALLY_RECEIVED: 'pending',
  RECEIVED: 'ok',
  CANCELLED: 'muted',
};
const orderLabel = (value: OrderStatus) => (value === 'DRAFT' ? 'Por enviar' : orderStatusLabel[value]);

const orders = ref<OrderSummary[]>([]);
const loading = ref(true);
const error = ref<ApiError | null>(null);
const status = ref<OrderStatus | null>(null);
// Taken from the unfiltered list, so the figure on the land keeps its meaning while filtering.
const waiting = ref<{ toSend: number; toReceive: number } | null>(null);

const waitingTotal = computed(() => (waiting.value ? waiting.value.toSend + waiting.value.toReceive : 0));

async function load() {
  loading.value = true;
  error.value = null;
  try {
    orders.value = await listOrders(session.store!.id, status.value ?? undefined);
    if (status.value === null) {
      waiting.value = {
        toSend: orders.value.filter((order) => order.status === 'DRAFT').length,
        toReceive: orders.value.filter((order) => ['SENT', 'ACCEPTED', 'PARTIALLY_RECEIVED'].includes(order.status)).length,
      };
    }
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    loading.value = false;
  }
}

function filter(next: OrderStatus | null) {
  if (status.value === next) return;
  status.value = next;
  load();
}

onMounted(load);
</script>

<template>
  <section class="page">
    <div class="hero">
      <div class="hero-copy">
        <h1 class="display">Pedidos</h1>
        <p class="sub">Sus pedidos a proveedores: los que armó, los que envió y lo que ya le llegó.</p>
        <RouterLink class="btn" to="/replenishment">
          Armar un pedido <span class="chip-dot"><Icon name="arrow" :size="16" /></span>
        </RouterLink>
      </div>

      <div class="hero-figure" aria-live="polite">
        <span v-if="(!waiting && loading) || (waiting && waitingTotal)" class="label">Por atender</span>
        <span v-if="!waiting && loading" class="skeleton" style="width: 120px; height: 72px"></span>
        <template v-else-if="waiting && waitingTotal">
          <strong class="value figure">{{ waitingTotal }}</strong>
          <span class="note">{{ waiting.toSend }} por enviar · {{ waiting.toReceive }} por recibir</span>
        </template>
        <strong v-else-if="waiting" class="zero">Todo al día con sus proveedores.</strong>
      </div>
    </div>

    <section class="area">
      <header class="area-head">
        <h2 class="section-title">Historial</h2>
        <div class="chips" role="group" aria-label="Filtrar por estado">
          <button class="chip" :aria-pressed="status === null" @click="filter(null)">Todos</button>
          <button v-for="value in ORDER_STATUSES" :key="value" class="chip" :aria-pressed="status === value" @click="filter(value)">
            {{ orderLabel(value) }}
          </button>
        </div>
      </header>

      <Transition name="reveal">
        <div v-if="error" class="error-box" role="alert">
          {{ error.message }}
          <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
        </div>
      </Transition>

      <div class="columns-head" aria-hidden="true">
        <span>Proveedor</span><span>Fecha</span><span class="num">Productos</span><span class="num">Monto</span><span>Estado</span><span></span>
      </div>

      <div v-if="loading" :aria-busy="true">
        <div v-for="n in 4" :key="n" class="order-row loading">
          <span class="skeleton" style="width: 60%; height: 16px"></span>
          <span class="skeleton" style="width: 80px"></span>
          <span class="skeleton num-skel" style="width: 24px"></span>
          <span class="skeleton num-skel" style="width: 64px"></span>
          <span class="skeleton" style="width: 84px; height: 24px"></span>
          <span></span>
        </div>
      </div>
      <template v-else>
        <RouterLink v-for="order in orders" :key="order.id" class="order-row" :to="`/orders/${order.id}`">
          <span class="supplier">{{ order.supplierName }}</span>
          <span class="when">{{ dateTime(order.issuedAt ?? order.createdAt) }}</span>
          <span class="num lines">{{ plural(order.lineCount, 'producto') }}</span>
          <span class="num amount">{{ money(order.total) }}</span>
          <span class="state"><span class="badge" :class="orderBadge[order.status]">{{ orderLabel(order.status) }}</span></span>
          <span class="go" aria-hidden="true"><Icon name="arrow" :size="18" /></span>
        </RouterLink>
        <p v-if="!orders.length && !error" class="empty-note">
          {{ status ? 'No tiene pedidos en este estado.' : 'Todavía no tiene pedidos.' }}
          <RouterLink v-if="!status" class="link" to="/replenishment">Arme el primero desde Reposición</RouterLink>
        </p>
      </template>
    </section>
  </section>
</template>

<style scoped>
.zero { font-size: 34px; line-height: 1.02; letter-spacing: -0.03em; font-weight: 800; max-width: 13ch; }
.area { display: grid; align-content: start; }
.area-head {
  display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap;
  padding-bottom: 12px; border-bottom: 1.5px solid var(--ink);
}
.area .error-box { margin-top: 14px; }
.columns-head, .order-row {
  display: grid; grid-template-columns: minmax(0, 1.4fr) 150px 110px 120px 170px 28px; align-items: center; gap: 16px;
}
.columns-head {
  padding: 12px 0 8px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
  color: var(--ink-soft); border-bottom: 1px solid var(--line);
}
.order-row {
  padding: 16px 4px 16px 0; border-bottom: 1px solid var(--line); text-decoration: none; color: inherit;
  transition: background-color var(--duration-fast) ease;
}
.order-row:last-of-type { border-bottom: 0; }
.supplier { font-weight: 700; font-size: 17px; letter-spacing: -0.015em; min-width: 0; }
.when { color: var(--ink-soft); font-size: 14px; font-weight: 600; }
.lines { color: var(--ink-soft); font-size: 14px; }
/* Money reads better with proportional figures: tabular ones open a gap around the decimal point. */
.amount { font-weight: 800; font-size: 16px; font-variant-numeric: proportional-nums; }
.num { text-align: right; font-variant-numeric: proportional-nums; }
.num-skel { margin-left: auto; }
.go { color: var(--ink-faint); transition: transform var(--duration-base) var(--ease-out), color var(--duration-fast) ease; }
@media (hover: hover) and (pointer: fine) {
  .order-row:not(.loading):hover { background: rgb(255 253 246 / 70%); }
  .order-row:not(.loading):hover .go { color: var(--ink); transform: translateX(3px); }
}
@media (max-width: 900px) {
  .columns-head { display: none; }
  .order-row { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; padding: 14px 0; }
  .supplier { grid-column: 1; }
  .amount { grid-column: 2; grid-row: 1; }
  .when { grid-column: 1; }
  .lines { grid-column: 2; grid-row: 2; }
  .state { grid-column: 1; padding-top: 4px; }
  .go { display: none; }
}
@media (prefers-reduced-motion: reduce) { .go { transition: none; } }
</style>
