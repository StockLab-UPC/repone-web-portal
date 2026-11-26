<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ApiError } from '../../api/http';
import {
  getSalesSummary,
  listAlerts,
  listExpiringLots,
  listProducts,
  listRecommendations,
  markAlertRead,
} from '../../api/repone';
import type { ExpiringLot, Product, SalesSummary, StoreAlert } from '../../api/types';
import { session } from '../../session/session';
import { calendarDate, dateTime, limaToday, longToday, money, plural } from '../../utils/format';
import Icon from '../../ui/Icon.vue';

/** Each block loads on its own: a stopped service only empties its own card. */
interface Block<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
}

const block = <T,>(): Block<T> => ({ data: null, loading: true, error: null });

const summary = ref<Block<SalesSummary>>(block());
const lowStock = ref<Block<Product[]>>(block());
const expiring = ref<Block<ExpiringLot[]>>(block());
const alerts = ref<Block<StoreAlert[]>>(block());
const weeklyRates = ref<Record<string, number>>({});
const showAllAlerts = ref(false);
const marking = ref<string | null>(null);

const unreadCount = computed(() => alerts.value.data?.filter((alert) => !alert.readAt).length ?? 0);
const firstName = computed(() => (session.user?.fullName ?? '').split(' ')[0]);
const greeting = computed(() => {
  const hour = Number(new Intl.DateTimeFormat('es-PE', { hour: 'numeric', hour12: false, timeZone: 'America/Lima' }).format(new Date()));
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
});

async function load<T>(target: { value: Block<T> }, fetcher: () => Promise<T>) {
  target.value = { ...target.value, loading: true, error: null };
  try {
    target.value = { data: await fetcher(), loading: false, error: null };
  } catch (e) {
    target.value = { data: null, loading: false, error: e instanceof ApiError ? e : null };
  }
}

function loadAlerts() {
  const storeId = session.store!.id;
  return load(alerts, () => listAlerts(storeId, showAllAlerts.value ? 'all' : 'unread'));
}

async function loadLowStock(storeId: string) {
  await load(lowStock, async () => {
    const first = await listProducts(storeId, '', 0, 100);
    const all = [...first.content];
    for (let page = 1; page < first.totalPages; page++) {
      all.push(...(await listProducts(storeId, '', page, 100)).content);
    }
    return all.filter((product) => product.lowStock).sort((a, b) => a.quantity - b.quantity);
  });
  // The weekly rate tells for how many days the stock lasts; without it the card still works.
  try {
    const recommendations = await listRecommendations(storeId, true);
    weeklyRates.value = Object.fromEntries(recommendations.map((item) => [item.productId, item.weeklyRate]));
  } catch {
    weeklyRates.value = {};
  }
}

function lastsFor(product: Product): string | null {
  const weekly = weeklyRates.value[product.id];
  if (!weekly) return null;
  const days = Math.floor(product.quantity / (weekly / 7));
  if (days <= 0) return 'Se acaba hoy';
  return `Alcanza para ${plural(days, 'día')}`;
}

function expiresText(lot: ExpiringLot): string {
  const units = plural(lot.remainingQuantity, 'unidad', 'unidades');
  if (lot.daysToExpire < 0) return `${units} · venció el ${calendarDate(lot.expiresOn)}`;
  if (lot.daysToExpire === 0) return `${units} · vence hoy`;
  return `${units} · vence en ${plural(lot.daysToExpire, 'día')}`;
}

async function markRead(alert: StoreAlert) {
  marking.value = alert.id;
  try {
    await markAlertRead(session.store!.id, alert.id);
    if (alerts.value.data) {
      alerts.value.data = showAllAlerts.value
        ? alerts.value.data.map((item) => (item.id === alert.id ? { ...item, readAt: new Date().toISOString() } : item))
        : alerts.value.data.filter((item) => item.id !== alert.id);
    }
  } catch (e) {
    alerts.value.error = e instanceof ApiError ? e : null;
  } finally {
    marking.value = null;
  }
}

function toggleAlerts() {
  showAllAlerts.value = !showAllAlerts.value;
  loadAlerts();
}

onMounted(() => {
  const storeId = session.store!.id;
  load(summary, () => getSalesSummary(storeId, limaToday()));
  loadLowStock(storeId);
  load(expiring, () => listExpiringLots(storeId, 30));
  loadAlerts();
});
</script>

<template>
  <section class="page">
    <div class="hero">
      <div class="hero-copy">
        <h1 class="display">{{ greeting }},<br />{{ firstName }}.</h1>
        <p class="date">{{ longToday() }} · {{ session.store?.name }}</p>
        <div class="hero-actions">
          <a v-if="lowStock.data?.length" class="btn btn-coral btn-sm" href="#acabando">
            {{ plural(lowStock.data.length, 'producto se está acabando', 'productos se están acabando') }}
          </a>
          <a v-if="unreadCount" class="btn btn-sun btn-sm" href="#alertas">{{ plural(unreadCount, 'alerta sin leer', 'alertas sin leer') }}</a>
        </div>
        <RouterLink class="btn" to="/sales">Nueva venta</RouterLink>
        <RouterLink class="btn" to="/replenishment">
          Ver qué comprar <span class="chip-dot"><Icon name="arrow" :size="16" /></span>
        </RouterLink>
      </div>

      <div class="hero-figure" aria-live="polite">
        <span class="label">Vendido hoy</span>
        <span v-if="summary.loading" class="skeleton" style="width: 220px; height: 72px"></span>
        <template v-else-if="summary.data">
          <strong class="value figure">{{ money(summary.data.total) }}</strong>
          <span class="note">{{ plural(summary.data.salesCount, 'venta') }} · {{ plural(summary.data.unitsSold, 'unidad', 'unidades') }}</span>
        </template>
        <span v-else class="note">No pudimos traer las ventas del día.</span>
      </div>
    </div>

    <div class="columns">
      <section id="acabando" class="area">
        <header class="area-head">
          <h2 class="section-title">Se están acabando</h2>
          <RouterLink class="link" to="/inventory">Ver inventario</RouterLink>
        </header>
        <div v-if="lowStock.loading" class="rows">
          <span v-for="n in 3" :key="n" class="skeleton" style="height: 18px"></span>
        </div>
        <div v-else-if="lowStock.error" class="error-box">{{ lowStock.error.message }}</div>
        <p v-else-if="!lowStock.data?.length" class="empty-note">Ningún producto llegó a su punto de reorden.</p>
        <ul v-else class="items">
          <li v-for="product in lowStock.data" :key="product.id">
            <div class="what">
              <strong>{{ product.name }}</strong>
              <small>{{ lastsFor(product) ?? `Se repone desde ${product.reorderPoint}` }}</small>
            </div>
            <span class="qty-box stock" :title="`Stock actual de ${product.name}`">{{ product.quantity }}</span>
          </li>
        </ul>
      </section>

      <section class="area expiring">
        <header class="area-head">
          <h2 class="section-title">Por vencer</h2>
          <span class="muted small">Próximos 30 días</span>
        </header>
        <div v-if="expiring.loading" class="rows">
          <span v-for="n in 3" :key="n" class="skeleton" style="height: 18px"></span>
        </div>
        <div v-else-if="expiring.error" class="error-box">{{ expiring.error.message }}</div>
        <p v-else-if="!expiring.data?.length" class="empty-note">Ningún lote vence en los próximos 30 días.</p>
        <ul v-else class="items">
          <li v-for="lot in expiring.data" :key="lot.lotId">
            <div class="what">
              <strong>{{ lot.productName }}</strong>
              <small>{{ expiresText(lot) }}</small>
            </div>
            <span class="badge" :class="lot.daysToExpire <= 7 ? 'low' : 'amber'">
              <Icon name="calendar" :size="14" /> {{ calendarDate(lot.expiresOn) }}
            </span>
          </li>
        </ul>
      </section>
    </div>

    <section id="alertas" class="area">
      <header class="area-head">
        <h2 class="section-title">Alertas</h2>
        <button class="btn btn-ghost btn-sm" @click="toggleAlerts">{{ showAllAlerts ? 'Solo sin leer' : 'Ver todas' }}</button>
      </header>
      <div v-if="alerts.loading && !alerts.data" class="rows">
        <span v-for="n in 2" :key="n" class="skeleton" style="height: 18px"></span>
      </div>
      <Transition name="reveal">
        <div v-if="alerts.error" class="error-box">
          {{ alerts.error.message }}
          <small v-if="alerts.error.correlationId">Código de seguimiento: {{ alerts.error.correlationId }}</small>
        </div>
      </Transition>
      <p v-if="!alerts.loading && alerts.data && !alerts.data.length" class="empty-note">
        {{ showAllAlerts ? 'Todavía no tiene alertas.' : 'No tiene alertas sin leer.' }}
      </p>
      <ul v-if="alerts.data?.length" class="items alerts">
        <li v-for="alert in alerts.data" :key="alert.id" :class="{ read: alert.readAt }">
          <span class="kind" :class="alert.type === 'LOW_STOCK' ? 'risk' : 'expiry'">
            <span class="medallion"><Icon :name="alert.type === 'LOW_STOCK' ? 'trend' : 'calendar'" :size="18" /></span>
            {{ alert.type === 'LOW_STOCK' ? 'Stock bajo' : 'Por vencer' }}
          </span>
          <div class="what">
            <strong>{{ alert.message }}</strong>
            <small>{{ dateTime(alert.createdAt) }}</small>
          </div>
          <button
            v-if="!alert.readAt"
            class="btn btn-quiet btn-sm"
            :disabled="marking === alert.id"
            @click="markRead(alert)"
          >
            <Icon name="check" :size="16" /> Leída
          </button>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.date { margin: 0; font-weight: 700; font-size: 16px; }
.hero-copy .btn:not(.btn-sm) { margin-top: 6px; }
.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 40px; }
.area { display: grid; gap: 6px; align-content: start; scroll-margin-top: 24px; }
.area-head {
  display: flex; justify-content: space-between; align-items: baseline; gap: 12px;
  padding-bottom: 10px; border-bottom: 1.5px solid var(--ink);
}
.small { font-size: 13px; }
.rows { display: grid; gap: 16px; padding: 14px 0; }
.items { list-style: none; margin: 0; padding: 0; display: grid; }
.items li {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  padding: 12px 0; border-bottom: 1px solid var(--line);
}
.items li:last-child { border-bottom: 0; }
.what { display: grid; gap: 2px; min-width: 0; }
.what strong { font-weight: 700; font-size: 16px; letter-spacing: -0.01em; }
.what small { color: var(--ink-soft); font-size: 14px; }
.alerts li { justify-content: flex-start; }
.alerts .what { flex: 1; }
.alerts .what strong { font-weight: 600; font-size: 15px; }
.alerts li.read { opacity: 0.55; }
.kind {
  display: inline-flex; align-items: center; gap: 10px; flex: none; width: 150px;
  font-size: 13px; font-weight: 800;
}
.medallion {
  display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; color: var(--ink); flex: none;
}
.kind.risk .medallion { background: var(--coral); }
.kind.expiry .medallion { background: var(--sun); }
@media (max-width: 900px) {
  .hero { padding-top: 8px; }
}
@media (max-width: 520px) {
  .alerts li { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; }
  .kind { width: auto; grid-column: 1; }
  .alerts .what { grid-column: 1; }
  .alerts li .btn { grid-column: 2; grid-row: 1 / 3; }
}
</style>
