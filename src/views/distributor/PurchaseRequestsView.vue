<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ApiError } from '../../api/http';
import { acceptPurchaseRequest, listPurchaseRequests } from '../../api/repone';
import type { PurchaseRequest, PurchaseRequestStatus } from '../../api/types';
import { toast } from '../../components/toast';
import { session } from '../../session/session';
import { dateTime, money, plural } from '../../utils/format';
import Icon from '../../ui/Icon.vue';

const status = ref<PurchaseRequestStatus>('PENDING');
const requests = ref<PurchaseRequest[]>([]);
const loading = ref(true);
const error = ref<ApiError | null>(null);
const expanded = ref<string | null>(null);
const accepting = ref<string | null>(null);

const totalAmount = computed(() => requests.value.reduce((sum, request) => sum + request.total, 0));

async function load() {
  loading.value = true;
  error.value = null;
  try {
    requests.value = await listPurchaseRequests(session.supplier!.id, status.value);
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    loading.value = false;
  }
}

function show(next: PurchaseRequestStatus) {
  if (status.value === next) return;
  status.value = next;
  expanded.value = null;
  load();
}

function toggle(orderId: string) {
  expanded.value = expanded.value === orderId ? null : orderId;
}

async function accept(request: PurchaseRequest) {
  accepting.value = request.orderId;
  error.value = null;
  try {
    await acceptPurchaseRequest(session.supplier!.id, request.orderId);
    requests.value = requests.value.filter((item) => item.orderId !== request.orderId);
    toast('Pedido aceptado', `${request.storeName} verá que su pedido fue aceptado.`);
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    accepting.value = null;
  }
}

onMounted(load);
</script>

<template>
  <section class="page">
    <div class="hero">
      <div class="hero-copy">
        <h1 class="display">Pedidos<br />de bodegas</h1>
        <p class="sub">Los pedidos que le enviaron las bodegas de su cartera desde Repone. Al aceptarlos, la bodega lo ve en su pantalla de pedidos.</p>
        <div class="chips" role="group" aria-label="Estado">
          <button class="chip" :aria-pressed="status === 'PENDING'" @click="show('PENDING')">Por aceptar</button>
          <button class="chip" :aria-pressed="status === 'ACCEPTED'" @click="show('ACCEPTED')">Aceptados</button>
        </div>
      </div>
      <div class="hero-figure" aria-live="polite">
        <span v-if="loading || requests.length" class="label">{{ status === 'PENDING' ? 'Por aceptar' : 'Aceptados' }}</span>
        <span v-if="loading" class="skeleton" style="width: 120px; height: 72px"></span>
        <template v-else-if="requests.length">
          <strong class="value figure">{{ requests.length }}</strong>
          <span class="note">{{ plural(requests.length, 'pedido') }} · {{ money(totalAmount) }}</span>
        </template>
        <strong v-else class="zero">{{ status === 'PENDING' ? 'Ninguno espera respuesta: está al día.' : 'Todavía no aceptó pedidos.' }}</strong>
      </div>
    </div>

    <Transition name="reveal">
      <div v-if="error" class="error-box" role="alert">
        {{ error.message }}
        <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
      </div>
    </Transition>

    <section class="area">
      <header class="area-head">
        <h2 class="section-title">{{ status === 'PENDING' ? 'Esperan su respuesta' : 'Ya aceptados' }}</h2>
        <span class="muted small">Toque un pedido para ver sus productos</span>
      </header>
      <div v-if="loading" class="rows">
        <span v-for="n in 3" :key="n" class="skeleton" style="height: 20px"></span>
      </div>
      <p v-else-if="!requests.length && !error" class="empty-note">
        {{ status === 'PENDING' ? 'No tiene pedidos por aceptar. Cuando una bodega le envíe uno, aparecerá aquí.' : 'Todavía no aceptó pedidos.' }}
      </p>
      <TransitionGroup v-else tag="ul" name="request" class="requests">
        <li v-for="request in requests" :key="request.orderId" class="request" :class="{ open: expanded === request.orderId }">
          <button class="summary" :aria-expanded="expanded === request.orderId" @click="toggle(request.orderId)">
            <span class="who">
              <strong>{{ request.storeName }}</strong>
              <small>{{ request.zone }} · {{ dateTime(request.issuedAt) }}</small>
            </span>
            <span class="how-much">
              <strong>{{ money(request.total) }}</strong>
              <small>{{ plural(request.lines.length, 'producto') }}</small>
            </span>
            <span class="badge" :class="request.status === 'ACCEPTED' ? 'ok' : 'pending'">
              {{ request.status === 'ACCEPTED' ? 'Aceptado' : 'Por aceptar' }}
            </span>
            <span class="chevron"><Icon name="chevron" :size="18" /></span>
          </button>
          <Transition name="reveal">
            <div v-if="expanded === request.orderId" class="detail">
              <div class="card table-wrap">
                <table class="data-table">
                  <thead>
                    <tr><th>Producto</th><th>SKU</th><th class="num">Cantidad</th><th class="num">Precio</th><th class="num">Subtotal</th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="line in request.lines" :key="line.lineNo">
                      <td class="wrap">{{ line.productName }}</td>
                      <td class="muted">{{ line.sku }}</td>
                      <td class="num">{{ line.quantity }}</td>
                      <td class="num">{{ money(line.priceSnapshot) }}</td>
                      <td class="num">{{ money(line.priceSnapshot * line.quantity) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="detail-actions">
                <span v-if="request.acceptedAt" class="muted">Aceptado el {{ dateTime(request.acceptedAt) }}</span>
                <button
                  v-if="request.status === 'PENDING'"
                  class="btn btn-pond"
                  :disabled="accepting === request.orderId"
                  @click="accept(request)"
                >
                  <span v-if="accepting === request.orderId" class="spinner" aria-hidden="true"></span>
                  {{ accepting === request.orderId ? 'Aceptando…' : 'Aceptar pedido' }}
                  <span v-if="accepting !== request.orderId" class="chip-dot"><Icon name="check" :size="16" /></span>
                </button>
              </div>
            </div>
          </Transition>
        </li>
      </TransitionGroup>
    </section>
  </section>
</template>

<style scoped>
.small { font-size: 13px; }
.zero { font-size: 30px; line-height: 1.05; letter-spacing: -0.03em; font-weight: 800; max-width: 14ch; }
.area { display: grid; gap: 6px; align-content: start; }
.area-head {
  display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap;
  padding-bottom: 10px; border-bottom: 1.5px solid var(--ink);
}
.rows { display: grid; gap: 18px; padding: 16px 0; }
.requests { list-style: none; margin: 0; padding: 0; display: grid; }
.request { border-bottom: 1px solid var(--line); }
.request:last-child { border-bottom: 0; }
.summary {
  width: 100%; display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; align-items: center; gap: 18px;
  padding: 16px 4px; border: 0; background: transparent; text-align: left; border-radius: 16px;
  transition: background-color var(--duration-fast) ease;
}
.who, .how-much { display: grid; gap: 2px; }
.who strong { font-size: 17px; font-weight: 800; letter-spacing: -0.015em; }
.how-much { text-align: right; }
.how-much strong { font-size: 17px; font-weight: 800; }
.who small, .how-much small { color: var(--ink-soft); font-size: 14px; }
.chevron {
  display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; border: 1.5px solid var(--ink);
  transition: transform var(--duration-base) var(--ease-out), background-color var(--duration-fast) ease;
}
.request.open .chevron { transform: rotate(180deg); background: var(--ink); color: var(--water); }
@media (hover: hover) and (pointer: fine) {
  .summary:hover { background: rgb(255 253 246 / 70%); }
}
.detail { display: grid; gap: 14px; padding: 4px 0 20px; }
.detail-actions { display: flex; justify-content: flex-end; align-items: center; gap: 14px; flex-wrap: wrap; }
.request-leave-active { transition: opacity var(--duration-fast) ease, transform var(--duration-fast) ease; }
.request-leave-to { opacity: 0; transform: translateX(12px); }
.request-move { transition: transform var(--duration-base) var(--ease-out); }
@media (max-width: 640px) {
  .summary { grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; }
  .summary .badge { grid-column: 1; justify-self: start; }
  .chevron { grid-column: 2; grid-row: 1; }
  .how-much { grid-column: 2; grid-row: 2; }
}
@media (prefers-reduced-motion: reduce) {
  .request-leave-to { transform: none; }
}
</style>
