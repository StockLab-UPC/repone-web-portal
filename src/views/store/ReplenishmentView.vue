<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ApiError } from '../../api/http';
import {
  adjustRecommendation,
  generateOrders,
  getReplenishmentSettings,
  listRecommendations,
  resetRecommendation,
  updateReplenishmentSettings,
} from '../../api/repone';
import type { Recommendation, ReplenishmentSettings } from '../../api/types';
import { toast } from '../../components/toast';
import { session } from '../../session/session';
import { decimal, plural } from '../../utils/format';
import Icon from '../../ui/Icon.vue';

const ADJUST_DELAY_MS = 500;

const router = useRouter();
const items = ref<Recommendation[]>([]);
const loading = ref(true);
const error = ref<ApiError | null>(null);
const showAll = ref(false);
const generating = ref(false);
const orderError = ref<ApiError | null>(null);
const saving = reactive<Record<string, boolean>>({});
const rowErrors = reactive<Record<string, string>>({});
const timers = new Map<string, number>();

const settings = ref<ReplenishmentSettings | null>(null);
const settingsForm = reactive({ coverageDays: '', safetyDays: '' });
const settingsOpen = ref(false);
const settingsSaving = ref(false);
const settingsError = ref<string | null>(null);

const storeId = () => session.store!.id;

const orderable = computed(() => items.value.filter((item) => item.status === 'READY' && item.approvedQuantity > 0));
const orderUnits = computed(() => orderable.value.reduce((sum, item) => sum + item.approvedQuantity, 0));
const orderSuppliers = computed(() => new Set(orderable.value.map((item) => item.supplierId ?? 'none')).size);
const withoutSupplier = computed(() => orderable.value.filter((item) => !item.supplierId));
const readyCount = computed(() => items.value.filter((item) => item.status === 'READY').length);
const learningCount = computed(() => items.value.filter((item) => item.status === 'LEARNING').length);

async function load(quiet = false) {
  if (!quiet) loading.value = true;
  error.value = null;
  try {
    items.value = await listRecommendations(storeId(), showAll.value);
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    loading.value = false;
  }
}

async function loadSettings() {
  try {
    settings.value = await getReplenishmentSettings(storeId());
    settingsForm.coverageDays = String(settings.value.coverageDays);
    settingsForm.safetyDays = String(settings.value.safetyDays);
  } catch {
    settings.value = null;
  }
}

function replace(updated: Recommendation) {
  items.value = items.value.map((item) => (item.productId === updated.productId ? updated : item));
}

/** The box changes at once; the server learns the new quantity after a short pause. */
function step(item: Recommendation, delta: number) {
  const next = Math.max(0, item.approvedQuantity + delta);
  if (next === item.approvedQuantity) return;
  const adjusted = next !== item.suggestedQuantity;
  replace({
    ...item,
    approvedQuantity: next,
    adjusted,
    explanation: adjusted ? `Usted lo cambió · sugerido ${item.suggestedQuantity}` : item.explanation,
  });
  delete rowErrors[item.productId];
  window.clearTimeout(timers.get(item.productId));
  timers.set(
    item.productId,
    window.setTimeout(() => persist(item.productId, next, item.suggestedQuantity), ADJUST_DELAY_MS),
  );
}

async function persist(productId: string, quantity: number, suggested: number) {
  saving[productId] = true;
  try {
    if (quantity === suggested) {
      await resetRecommendation(storeId(), productId);
      await load(true);
    } else {
      replace(await adjustRecommendation(storeId(), productId, quantity));
    }
  } catch (e) {
    rowErrors[productId] = e instanceof ApiError ? e.message : 'No se pudo guardar la cantidad.';
  } finally {
    saving[productId] = false;
  }
}

async function reset(item: Recommendation) {
  window.clearTimeout(timers.get(item.productId));
  saving[item.productId] = true;
  try {
    await resetRecommendation(storeId(), item.productId);
    await load(true);
  } catch (e) {
    rowErrors[item.productId] = e instanceof ApiError ? e.message : 'No se pudo volver a la sugerencia.';
  } finally {
    saving[item.productId] = false;
  }
}

async function buildOrders() {
  orderError.value = null;
  generating.value = true;
  try {
    const orders = await generateOrders(
      storeId(),
      orderable.value.map((item) => ({ productId: item.productId, quantity: item.approvedQuantity })),
    );
    toast(
      orders.length === 1 ? 'Pedido armado' : 'Pedidos armados',
      `${plural(orders.length, 'pedido', 'pedidos')} en borrador, uno por proveedor. Revíselos y envíelos.`,
    );
    await router.push('/orders');
  } catch (e) {
    orderError.value = e instanceof ApiError ? e : null;
  } finally {
    generating.value = false;
  }
}

async function saveSettings() {
  settingsError.value = null;
  const coverageDays = Number(settingsForm.coverageDays);
  const safetyDays = Number(settingsForm.safetyDays);
  if (!Number.isInteger(coverageDays) || coverageDays <= 0 || !(safetyDays >= 0)) {
    settingsError.value = 'La cobertura debe ser un número entero de días y la seguridad no puede ser negativa.';
    return;
  }
  settingsSaving.value = true;
  try {
    settings.value = await updateReplenishmentSettings(storeId(), {
      coverageDays,
      safetyDays,
      policy: settings.value?.policy ?? 'FOUR_WEEK_AVERAGE',
    });
    settingsOpen.value = false;
    toast('Ajustes guardados', `Cobertura de ${plural(coverageDays, 'día')} y ${decimal(safetyDays)} días de seguridad.`);
    await load(true);
  } catch (e) {
    settingsError.value = e instanceof ApiError ? e.message : 'No se pudieron guardar los ajustes.';
  } finally {
    settingsSaving.value = false;
  }
}

function toggleAll() {
  showAll.value = !showAll.value;
  load();
}

onMounted(() => {
  load();
  loadSettings();
});
onBeforeUnmount(() => timers.forEach((timer) => window.clearTimeout(timer)));
</script>

<template>
  <section class="page">
    <div class="hero">
      <div class="hero-copy">
        <h1 class="display">Qué comprar<br />esta semana</h1>
        <p class="sub">
          Calculado con sus ventas de las 4 semanas completas anteriores, su stock y lo que ya pidió. Cambie cualquier
          cantidad: usted decide.
        </p>
        <div class="hero-actions">
          <button class="btn btn-ghost btn-sm" :aria-expanded="settingsOpen" @click="settingsOpen = !settingsOpen">
            <Icon name="sliders" :size="16" /> Ajustes del cálculo
          </button>
          <button class="btn btn-ghost btn-sm" :aria-pressed="showAll" @click="toggleAll">
            <Icon name="filter" :size="16" /> {{ showAll ? 'Solo lo que hay que reponer' : 'Ver todos los productos' }}
          </button>
        </div>
      </div>

      <div class="hero-figure" aria-live="polite">
        <span v-if="loading || orderUnits > 0" class="label">Para pedir</span>
        <span v-if="loading" class="skeleton" style="width: 200px; height: 72px"></span>
        <template v-else-if="orderUnits > 0">
          <strong class="value figure">{{ orderUnits }}<span class="unit">{{ orderUnits === 1 ? 'unidad' : 'unidades' }}</span></strong>
          <span class="note">
            {{ plural(orderable.length, 'producto') }} · {{ plural(orderSuppliers, 'proveedor', 'proveedores') }}
          </span>
        </template>
        <template v-else>
          <strong class="zero">Nada por pedir esta semana.</strong>
          <span class="note">Con su stock y lo que ya pidió, le alcanza hasta la próxima compra.</span>
        </template>
      </div>
    </div>

    <Transition name="reveal">
      <form v-if="settingsOpen" class="card settings" @submit.prevent="saveSettings">
        <div class="settings-copy">
          <h2 class="section-title">Ajustes del cálculo</h2>
          <p class="muted">
            Repone sugiere lo necesario para cubrir los días de cobertura más un colchón de seguridad, descontando su stock
            y lo que ya pidió.
          </p>
        </div>
        <div class="form-grid">
          <label class="field">Días de cobertura<input v-model="settingsForm.coverageDays" inputmode="numeric" required /></label>
          <label class="field">Días de seguridad<input v-model="settingsForm.safetyDays" inputmode="decimal" required /></label>
        </div>
        <Transition name="reveal">
          <div v-if="settingsError" class="error-box" role="alert">{{ settingsError }}</div>
        </Transition>
        <div class="dialog-buttons">
          <button type="button" class="btn btn-ghost" @click="settingsOpen = false">Cancelar</button>
          <button class="btn" type="submit" :disabled="settingsSaving">
            <span v-if="settingsSaving" class="spinner" aria-hidden="true"></span>
            {{ settingsSaving ? 'Guardando…' : 'Guardar ajustes' }}
          </button>
        </div>
      </form>
    </Transition>

    <Transition name="reveal">
      <div v-if="error" class="error-box" role="alert">
        {{ error.message }}
        <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
      </div>
    </Transition>

    <section v-if="loading || items.length || !error" class="area" :aria-busy="loading">
      <header class="area-head">
        <h2 class="section-title">
          {{ showAll ? 'Todos los productos' : 'Para reponer' }}
          <span v-if="!loading" class="count">{{ readyCount }} con sugerencia<template v-if="learningCount"> · {{ learningCount }} aprendiendo</template></span>
        </h2>
        <div class="legend" aria-label="Cómo leer las cantidades">
          <span><span class="qty-box suggested mini">8</span> Sugerido</span>
          <span><span class="qty-box adjusted mini">8</span> Cambiado por usted</span>
          <span><span class="qty-box stock mini">8</span> Stock</span>
        </div>
      </header>

      <div class="columns-head" aria-hidden="true">
        <span>Producto</span><span class="c-stock">Stock</span><span class="c-qty">Pedir</span>
      </div>

      <div v-if="loading" class="rows-loading">
        <div v-for="n in 4" :key="n" class="row">
          <div class="info"><span class="skeleton" style="width: 45%; height: 16px"></span><span class="skeleton" style="width: 65%"></span></div>
          <span class="skeleton c-stock" style="width: 54px; height: 40px"></span>
          <span class="skeleton c-qty" style="width: 150px; height: 40px"></span>
        </div>
      </div>
      <p v-else-if="!items.length && !error" class="empty-note">
        <template v-if="showAll">Todavía no hay productos para analizar. Registre productos y ventas para empezar.</template>
        <template v-else>
          Por ahora no necesita reponer nada: su stock alcanza para la semana.
          <button class="btn btn-quiet btn-sm" @click="toggleAll">Ver todos los productos</button>
        </template>
      </p>
      <ul v-else class="rows">
        <li v-for="item in items" :key="item.productId" class="row" :class="{ learning: item.status === 'LEARNING' }">
          <div class="info">
            <strong>{{ item.productName }}</strong>
            <small v-if="item.status === 'LEARNING'" class="why learning-note">
              <Icon name="clock" :size="14" />
              {{ item.explanation }}
            </small>
            <small v-else class="why" :class="{ changed: item.adjusted }">{{ item.explanation }}</small>
            <small class="supplier">
              <template v-if="item.supplierName"><Icon name="truck" :size="14" /> {{ item.supplierName }}</template>
              <RouterLink v-else class="tag warn" to="/inventory">Sin proveedor · asignar</RouterLink>
            </small>
            <small v-if="rowErrors[item.productId]" class="row-error" role="alert">{{ rowErrors[item.productId] }}</small>
          </div>

          <span class="qty-box stock c-stock" :title="`Stock actual: ${item.stock}`">
            {{ item.stock }}<span class="visually-hidden"> en stock</span>
          </span>

          <div class="c-qty">
            <div v-if="item.status === 'READY'" class="stepper" :aria-busy="saving[item.productId]">
              <button
                class="step"
                :aria-label="`Quitar una unidad de ${item.productName}`"
                :disabled="item.approvedQuantity === 0"
                @click="step(item, -1)"
              >
                <Icon name="minus" :size="16" />
              </button>
              <span class="qty-box" :class="item.adjusted ? 'adjusted' : 'suggested'" aria-live="polite">{{ item.approvedQuantity }}</span>
              <button class="step" :aria-label="`Agregar una unidad de ${item.productName}`" @click="step(item, 1)">
                <Icon name="plus" :size="16" />
              </button>
            </div>
            <span v-else class="qty-box learning" title="Todavía aprendiendo">—</span>
          </div>

          <div class="c-reset">
            <button v-if="item.adjusted" class="btn btn-quiet btn-sm" :disabled="saving[item.productId]" @click="reset(item)">
              <Icon name="undo" :size="15" /> Usar sugerido
            </button>
          </div>
        </li>
      </ul>
    </section>

    <Transition name="reveal">
      <div v-if="orderError" class="error-box" role="alert">
        {{ orderError.message }}
        <template v-if="orderError.code === 'PRODUCTS_WITHOUT_SUPPLIER'">
          <RouterLink class="link" to="/inventory">Asignar proveedor en el inventario</RouterLink>
        </template>
        <small v-if="orderError.correlationId">Código de seguimiento: {{ orderError.correlationId }}</small>
      </div>
    </Transition>

    <div v-if="items.length" class="order-bar">
      <div class="order-totals">
        <strong>{{ plural(orderable.length, 'producto') }} · {{ plural(orderSuppliers, 'proveedor', 'proveedores') }}</strong>
        <small>
          {{ plural(orderUnits, 'unidad', 'unidades') }} en total
          <template v-if="withoutSupplier.length"> · <span class="missing">{{ withoutSupplier.length }} sin proveedor</span></template>
        </small>
      </div>
      <button class="btn" :disabled="generating || orderable.length === 0" @click="buildOrders">
        <span v-if="generating" class="spinner" aria-hidden="true"></span>
        {{ generating ? 'Armando…' : 'Armar pedidos' }}
        <span v-if="!generating" class="chip-dot"><Icon name="arrow" :size="16" /></span>
      </button>
    </div>
  </section>
</template>

<style scoped>
/* Taller than the shared hero: the list must start below the coast, not on it. */
.hero { min-height: 440px; }
.hero-figure .value { display: inline-flex; align-items: baseline; gap: 12px; }
.hero-figure .unit { font-size: 26px; letter-spacing: -0.02em; }
.zero { font-size: 34px; line-height: 1.02; letter-spacing: -0.03em; font-weight: 800; max-width: 13ch; }

.settings { padding: 26px; display: grid; gap: 18px; max-width: 760px; }
.settings-copy { display: grid; gap: 6px; }
.settings-copy p { margin: 0; font-size: 15px; max-width: 60ch; }

.area { display: grid; gap: 0; align-content: start; }
.area-head {
  display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap;
  padding-bottom: 12px; border-bottom: 1.5px solid var(--ink);
}
.count { margin-left: 8px; font-size: 15px; font-weight: 700; color: var(--ink-soft); letter-spacing: 0; }
.legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; font-weight: 600; color: var(--ink-soft); }
.legend > span { display: inline-flex; align-items: center; gap: 7px; }

/* Fixed furniture: every product keeps its stock and quantity in the same columns. */
.row, .columns-head {
  display: grid; grid-template-columns: minmax(0, 1fr) 74px 172px 150px; align-items: center; gap: 16px;
}
.columns-head {
  padding: 12px 0 8px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
  color: var(--ink-soft); border-bottom: 1px solid var(--line);
}
.c-stock { justify-self: center; }
.c-qty { justify-self: center; }
.c-reset { justify-self: end; }
.rows, .rows-loading { list-style: none; margin: 0; padding: 0; display: grid; }
.row { padding: 14px 0; border-bottom: 1px solid var(--line); }
.row:last-child { border-bottom: 0; }
.info { display: grid; gap: 3px; min-width: 0; }
.info strong { font-size: 17px; font-weight: 700; letter-spacing: -0.015em; }
.info small { font-size: 14px; color: var(--ink-soft); }
.why.changed {
  justify-self: start; color: var(--ink); font-weight: 700; background: var(--lilac);
  padding: 1px 10px; border-radius: 999px; margin-left: -2px;
}
.learning-note { display: inline-flex; align-items: center; gap: 6px; }
.supplier { display: inline-flex; gap: 6px; align-items: center; font-weight: 600; }
.row-error { color: var(--coral-ink) !important; font-weight: 600; }
.row.learning .info strong { color: var(--ink-soft); font-weight: 600; }

.stepper { display: inline-flex; align-items: center; gap: 8px; }
.step {
  display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%;
  border: 1.5px solid var(--ink); background: var(--paper); color: var(--ink);
  transition: background-color var(--duration-fast) ease, transform var(--duration-press) var(--ease-out);
}
.step:active:not(:disabled) { transform: scale(0.97); }
.step:disabled { opacity: 0.35; cursor: default; }
@media (hover: hover) and (pointer: fine) { .step:hover:not(:disabled) { background: var(--land-soft); } }

/* The order bar floats over the list as one capsule. */
.order-bar {
  position: sticky; bottom: 18px; z-index: 6; display: flex; justify-content: space-between; align-items: center;
  gap: 16px; padding: 8px 8px 8px 26px; background: var(--paper); border: 1.5px solid var(--ink); border-radius: 999px;
  box-shadow: 0 14px 34px rgb(44 46 42 / 16%);
}
.order-totals { display: grid; gap: 1px; min-width: 0; }
.order-totals strong { font-size: 16px; font-weight: 800; letter-spacing: -0.01em; }
.order-totals small { font-size: 14px; color: var(--ink-soft); font-weight: 600; }
.missing { color: var(--coral-ink); }

@media (max-width: 900px) {
  .row, .columns-head { grid-template-columns: minmax(0, 1fr) auto; }
  .columns-head { display: none; }
  .row { gap: 10px 12px; }
  .info { grid-column: 1 / -1; }
  .c-stock { justify-self: start; }
  .c-qty { justify-self: end; }
  .c-reset { grid-column: 1 / -1; justify-self: end; }
  .c-reset:empty { display: none; }
  .hero { min-height: 0; }
  .count { display: block; margin: 6px 0 0; }
  /* Above the capsule navigation that sits at the thumb. */
  .order-bar { bottom: 92px; gap: 10px; padding: 6px 6px 6px 18px; }
  .order-totals strong { font-size: 14px; }
  .order-totals small { font-size: 13px; }
  .order-bar .btn { padding-inline: 16px 18px; }
}
@media (prefers-reduced-motion: reduce) { .step:active:not(:disabled) { transform: none; } }
</style>
