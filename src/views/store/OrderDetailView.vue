<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { ApiError } from '../../api/http';
import { cancelOrder, getOrder, sendOrder } from '../../api/repone';
import type { Order, OrderSending, OrderStatus } from '../../api/types';
import AppDialog from '../../components/AppDialog.vue';
import ReceiveOrderDialog from '../../components/ReceiveOrderDialog.vue';
import { toast } from '../../components/toast';
import { session } from '../../session/session';
import { dateTime, money, plural } from '../../utils/format';
import { orderStatusLabel } from '../../utils/orders';
import Icon from '../../ui/Icon.vue';

// Status capsules: colour and line form together (see the orders list).
const orderBadge: Record<OrderStatus, string> = {
  DRAFT: 'pending',
  SENT: 'brand',
  ACCEPTED: 'brand',
  PARTIALLY_RECEIVED: 'pending',
  RECEIVED: 'ok',
  CANCELLED: 'muted',
};
const orderLabel = (value: OrderStatus) => (value === 'DRAFT' ? 'Por enviar' : orderStatusLabel[value]);

const props = defineProps<{ orderId: string }>();

const order = ref<Order | null>(null);
const loading = ref(true);
const error = ref<ApiError | null>(null);
const actionError = ref<ApiError | null>(null);
const sending = ref(false);
const shared = ref<OrderSending | null>(null);
const showReceive = ref(false);
const confirmCancel = ref(false);
const cancelling = ref(false);

const storeId = () => session.store!.id;
const canSend = computed(() => order.value?.status === 'DRAFT');
const pendingReceipt = computed(() => order.value?.receipts.some(r => r.status === 'PENDING') ?? false);
const canReceive = computed(() => !pendingReceipt.value && ['SENT', 'ACCEPTED', 'PARTIALLY_RECEIVED'].includes(order.value?.status ?? ''));
const canCancel = computed(
  () => ['DRAFT', 'SENT', 'ACCEPTED'].includes(order.value?.status ?? '') && !order.value?.receipts.length,
);
const pendingUnits = computed(() => order.value?.lines.reduce((sum, line) => sum + line.pendingQuantity, 0) ?? 0);
const orderedUnits = computed(() => order.value?.lines.reduce((sum, line) => sum + line.quantity, 0) ?? 0);
const figureNote = computed(() => {
  if (!order.value) return '';
  const products = plural(order.value.lines.length, 'producto');
  if (order.value.status === 'DRAFT') return `${products} · ${plural(orderedUnits.value, 'unidad', 'unidades')} por enviar`;
  if (order.value.status === 'CANCELLED') return `${products} · pedido cancelado`;
  if (pendingUnits.value === 0) return `${products} · todo llegó`;
  return `${products} · ${plural(pendingUnits.value, 'unidad', 'unidades')} por llegar`;
});
const productName = (productId: string) =>
  order.value?.lines.find((line) => line.productId === productId)?.productName ?? 'Producto';

async function load() {
  loading.value = true;
  error.value = null;
  try {
    order.value = await getOrder(storeId(), props.orderId);
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    loading.value = false;
  }
}

async function send() {
  actionError.value = null;
  sending.value = true;
  try {
    const result = await sendOrder(storeId(), props.orderId);
    order.value = result.order;
    shared.value = result;
    if (result.channel === 'WHATSAPP' && result.whatsappUrl) {
      window.open(result.whatsappUrl, '_blank', 'noopener');
      toast('Pedido listo para WhatsApp', 'Se abrió WhatsApp con el pedido en texto. Revíselo y envíelo.');
    } else {
      toast('Pedido enviado', `${result.order.supplierName} lo verá en su panel de Repone.`);
    }
  } catch (e) {
    actionError.value = e instanceof ApiError ? e : null;
  } finally {
    sending.value = false;
  }
}

function onReceived(updated: Order) {
  order.value = updated;
  showReceive.value = false;
  toast('Recepción registrada', pendingReceipt.value
    ? 'Esperando confirmación del inventario.'
    : 'Inventario confirmado.');

}

async function cancel() {
  actionError.value = null;
  cancelling.value = true;
  try {
    order.value = await cancelOrder(storeId(), props.orderId);
    confirmCancel.value = false;
    toast('Pedido cancelado');
  } catch (e) {
    confirmCancel.value = false;
    actionError.value = e instanceof ApiError ? e : null;
  } finally {
    cancelling.value = false;
  }
}

async function copyMessage() {
  if (!shared.value) return;
  try {
    await navigator.clipboard.writeText(shared.value.message);
    toast('Texto copiado');
  } catch {
    // Clipboard can be blocked; the text stays visible for a manual copy.
  }
}

let refreshTimer: ReturnType<typeof setInterval> | undefined;
let refreshing = false;
async function refreshPending() {
  if (!pendingReceipt.value || refreshing) return;
  refreshing = true;
  try {
    order.value = await getOrder(storeId(), props.orderId);
  } catch { /* next poll retries; never claim confirmation on failure */ }
  finally { refreshing = false; }
}
onMounted(() => { void load(); refreshTimer = setInterval(refreshPending, 3000); });
onBeforeUnmount(() => clearInterval(refreshTimer));
</script>

<template>
  <section class="page">
    <RouterLink class="back" to="/orders"><Icon name="chevron" :size="18" class="back-icon" /> Pedidos</RouterLink>

    <div v-if="loading" class="hero">
      <div class="hero-copy">
        <span class="skeleton" style="width: 160px; height: 24px"></span>
        <span class="skeleton" style="width: 70%; height: 56px"></span>
        <span class="skeleton" style="width: 50%"></span>
      </div>
      <div class="hero-figure"><span class="skeleton" style="width: 220px; height: 72px"></span></div>
    </div>
    <div v-else-if="error" class="error-box" role="alert">
      {{ error.message }}
      <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
    </div>

    <template v-else-if="order">
      <div class="hero">
        <div class="hero-copy">
          <h1 class="display">{{ order.supplierName }}</h1>
          <div class="states">
            <span class="badge" :class="orderBadge[order.status]">{{ orderLabel(order.status) }}</span>
            <span class="channel">
              <Icon :name="order.supplierRegistered ? 'send' : 'chat'" :size="15" />
              {{ order.supplierRegistered ? 'Recibe en Repone' : 'Se envía por WhatsApp' }}
            </span>
          </div>
          <p class="sub meta">
            <span>Armado {{ dateTime(order.createdAt) }}</span>
            <span v-if="order.issuedAt">Enviado {{ dateTime(order.issuedAt) }}</span>
            <span v-if="order.acceptedAt">Aceptado {{ dateTime(order.acceptedAt) }}</span>
          </p>
          <div class="hero-actions">
            <button v-if="canSend" class="btn" :disabled="sending" @click="send">
              <span v-if="sending" class="spinner" aria-hidden="true"></span>
              <Icon v-else :name="order.supplierRegistered ? 'send' : 'chat'" :size="18" />
              {{ order.supplierRegistered ? 'Enviar' : 'Compartir por WhatsApp' }}
              <span class="chip-dot"><Icon name="arrow" :size="16" /></span>
            </button>
            <button v-if="canReceive" class="btn" @click="showReceive = true">
              <Icon name="receive" :size="18" /> Registrar recepción
              <span class="chip-dot"><Icon name="arrow" :size="16" /></span>
            </button>
            <button v-if="canCancel" class="btn btn-ghost" @click="confirmCancel = true">Cancelar pedido</button>
          </div>
        </div>

        <div class="hero-figure">
          <span class="label">Monto del pedido</span>
          <strong class="value figure">{{ money(order.total) }}</strong>
          <span class="note">{{ figureNote }}</span>
        </div>
      </div>

      <Transition name="reveal">
        <div v-if="actionError" class="error-box" role="alert">
          {{ actionError.message }}
          <small v-if="actionError.correlationId">Código de seguimiento: {{ actionError.correlationId }}</small>
        </div>
      </Transition>

      <Transition name="reveal">
        <section v-if="shared && shared.channel === 'WHATSAPP'" class="card shared">
          <header class="shared-head">
            <h2 class="section-title">Texto del pedido</h2>
            <div class="shared-actions">
              <button class="btn btn-ghost btn-sm" @click="copyMessage"><Icon name="copy" :size="16" /> Copiar</button>
              <a v-if="shared.whatsappUrl" class="btn btn-sm" :href="shared.whatsappUrl" target="_blank" rel="noopener">
                <Icon name="chat" :size="16" /> Abrir WhatsApp
              </a>
            </div>
          </header>
          <pre>{{ shared.message }}</pre>
        </section>
      </Transition>

      <section class="area">
        <header class="area-head">
          <h2 class="section-title">Lo que se pidió</h2>
          <span class="muted small">{{ plural(orderedUnits, 'unidad', 'unidades') }}</span>
        </header>
        <div class="table-wrap">
          <table class="data-table lines">
            <thead>
              <tr>
                <th>Producto</th><th class="num">Pedido</th><th class="num">Llegó</th><th class="num">Falta</th>
                <th class="num">Precio</th><th class="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="line in order.lines" :key="line.lineNo">
                <td class="wrap"><strong>{{ line.productName }}</strong> <span class="muted sku">{{ line.sku }}</span></td>
                <td class="num">{{ line.quantity }}</td>
                <td class="num">{{ line.receivedQuantity }}</td>
                <td class="num">
                  <span v-if="line.pendingQuantity > 0 && order.status !== 'DRAFT' && order.status !== 'CANCELLED'" class="pending">
                    {{ line.pendingQuantity }}
                  </span>
                  <span v-else class="muted">{{ line.pendingQuantity }}</span>
                </td>
                <td class="num muted money">{{ money(line.priceSnapshot) }}</td>
                <td class="num strong money">{{ money(line.priceSnapshot * line.quantity) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div v-if="pendingReceipt" class="error-box" role="status">Recepción pendiente de confirmación del inventario. No registre otra hasta que se confirme. Se actualiza automáticamente.</div>
      <section v-if="order.receipts.length" class="area">
        <header class="area-head"><h2 class="section-title">Recepciones</h2></header>
        <ul class="receipts">
          <li v-for="receipt in order.receipts" :key="receipt.receiptId">
            <Icon name="receive" :size="18" class="receipt-icon" />
            <div>
              <strong>{{ dateTime(receipt.receivedAt) }} · {{ receipt.status === 'PENDING' ? 'Pendiente de inventario' : 'Confirmada' }}</strong>
              <span class="muted">
                {{ receipt.lines.map((line) => `${productName(line.productId)}: ${plural(line.quantity, 'unidad', 'unidades')}`).join(' · ') }}
              </span>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <Transition name="modal">
      <ReceiveOrderDialog v-if="showReceive && order" :store-id="session.store!.id" :order="order" @close="showReceive = false" @received="onReceived" />
    </Transition>
    <Transition name="modal">
      <AppDialog v-if="confirmCancel" title="¿Cancelar este pedido?" :busy="cancelling" @close="confirmCancel = false">
        <p class="muted confirm">El pedido quedará cancelado y ya no contará como mercadería por llegar.</p>
        <div class="dialog-buttons">
          <button class="btn btn-ghost" data-autofocus @click="confirmCancel = false">Volver</button>
          <button class="btn btn-coral" :disabled="cancelling" @click="cancel">{{ cancelling ? 'Cancelando…' : 'Sí, cancelar' }}</button>
        </div>
      </AppDialog>
    </Transition>
  </section>
</template>

<style scoped>
.back {
  display: inline-flex; align-items: center; gap: 4px; width: fit-content; font-weight: 700; font-size: 15px;
  text-decoration: none; padding: 6px 14px 6px 8px; border-radius: 999px; border: 1.5px solid var(--line-strong);
  transition: border-color var(--duration-fast) ease, transform var(--duration-press) var(--ease-out);
}
.back:active { transform: scale(0.97); }
.back-icon { transform: rotate(90deg); }
@media (hover: hover) and (pointer: fine) { .back:hover { border-color: var(--ink); } }
.hero { min-height: 320px; }
.states { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.channel { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; }
.meta { font-size: 15px; display: flex; flex-wrap: wrap; column-gap: 14px; row-gap: 2px; }
.meta span { white-space: nowrap; }
.meta span + span::before { content: '·'; margin-right: 14px; color: var(--ink-faint); }
.hero-figure .value { font-size: 80px; }

.shared { padding: 22px 24px; display: grid; gap: 12px; max-width: 760px; }
.shared-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.shared-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.shared pre {
  margin: 0; white-space: pre-wrap; font: inherit; font-size: 15px; line-height: 1.55; padding: 14px 18px;
  background: var(--water); border-radius: 18px;
}

.area { display: grid; gap: 0; align-content: start; }
.area-head {
  display: flex; justify-content: space-between; align-items: baseline; gap: 12px;
  padding-bottom: 12px; border-bottom: 1.5px solid var(--ink);
}
.small { font-size: 14px; font-weight: 600; }
.lines th { border-bottom-width: 1px; border-bottom-color: var(--line); }
.lines th.num { text-align: right; }
.lines .money { font-variant-numeric: proportional-nums; }
.lines td { padding-inline: 12px; }
.lines td:first-child, .lines th:first-child { padding-left: 0; }
.lines td:last-child, .lines th:last-child { padding-right: 0; }
.lines strong { font-weight: 700; }
.sku { font-size: 13px; }
.strong { font-weight: 800; }
.pending {
  display: inline-grid; place-items: center; min-width: 34px; padding: 1px 10px; border-radius: 999px;
  background: var(--sun); border: 1.5px dashed var(--ink); font-weight: 800;
}
.receipts { list-style: none; margin: 0; padding: 0; display: grid; }
.receipts li { display: flex; gap: 12px; align-items: flex-start; padding: 14px 0; border-bottom: 1px solid var(--line); }
.receipts li:last-child { border-bottom: 0; }
.receipts li > div { display: grid; gap: 2px; font-size: 15px; }
.receipt-icon { margin-top: 2px; color: var(--land-ink); }
.confirm { margin: 0; font-size: 15px; }
@media (max-width: 900px) {
  .hero { min-height: 0; }
  .hero-figure .value { font-size: 60px; }
  .hero-actions .btn { flex: 1 1 auto; }
  .meta { display: grid; }
  .meta span + span::before { content: none; }
}
@media (prefers-reduced-motion: reduce) { .back:active { transform: none; } }
</style>
