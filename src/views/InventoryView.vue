<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { ApiError } from '../api/http';
import { listProducts, listRecommendations, listStoreSuppliers } from '../api/repone';
import type { ImportResult, Lot, Product, ProductPage, Supplier } from '../api/types';
import AssignSupplierDialog from '../components/AssignSupplierDialog.vue';
import ImportProductsDialog from '../components/ImportProductsDialog.vue';
import ProductFormDialog from '../components/ProductFormDialog.vue';
import RegisterLotDialog from '../components/RegisterLotDialog.vue';
import { toast } from '../components/toast';
import { session } from '../session/session';
import Icon from '../ui/Icon.vue';
import { calendarDate, decimal, plural } from '../utils/format';

const PAGE_SIZE = 20;
const OVERVIEW_SIZE = 100;
const money = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });
const skeletonWidths = ['62%', '48%', '70%', '55%', '40%'];

const query = ref('');
const page = ref(0);
const result = ref<ProductPage | null>(null);
const loading = ref(false);
const error = ref<ApiError | null>(null);
const showForm = ref(false);
const freshId = ref<string | null>(null);
const showImport = ref(false);
const supplierTarget = ref<Product | null>(null);
const lotTarget = ref<Product | null>(null);
const suppliers = ref<Supplier[]>([]);
// The figure on the land counts the whole catalog, not only the page or the search on screen.
const overview = ref<{ total: number; low: number; counted: number } | null>(null);
let debounce: number | undefined;

// Weekly sales per product, so every row carries the same furniture as Reposición.
const weeklyRates = ref<Record<string, number>>({});

async function loadRates() {
  if (!session.store) return;
  try {
    const recommendations = await listRecommendations(session.store.id, true);
    weeklyRates.value = Object.fromEntries(recommendations.map((item) => [item.productId, item.weeklyRate]));
  } catch {
    weeklyRates.value = {};
  }
}

function salesLine(product: Product): string {
  const weekly = weeklyRates.value[product.id];
  if (!weekly) return 'Todavía sin ventas suficientes para calcular';
  const days = Math.floor(product.quantity / (weekly / 7));
  const cover = days <= 0 ? 'se acaba hoy' : `alcanza para ${plural(days, 'día')}`;
  return `Vende ${decimal(weekly >= 10 ? Math.round(weekly) : weekly)} por semana · ${cover}`;
}

const supplierName = (id: string | null | undefined) =>
  id ? (suppliers.value.find((supplier) => supplier.id === id)?.name ?? 'Asignado') : null;

async function loadSuppliers() {
  if (!session.store) return;
  try {
    suppliers.value = await listStoreSuppliers(session.store.id);
  } catch {
    // Without the supplier service the catalog still works; the column shows the raw state.
    suppliers.value = [];
  }
}

async function loadOverview() {
  if (!session.store) return;
  try {
    const all = await listProducts(session.store.id, '', 0, OVERVIEW_SIZE);
    overview.value = {
      total: all.totalElements,
      low: all.content.filter((product) => product.lowStock).length,
      counted: all.content.length,
    };
  } catch {
    overview.value = null;
  }
}

async function load() {
  if (!session.store) return;
  loading.value = true;
  error.value = null;
  try {
    result.value = await listProducts(session.store.id, query.value, page.value, PAGE_SIZE);
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    loading.value = false;
  }
}

watch(query, () => {
  window.clearTimeout(debounce);
  debounce = window.setTimeout(() => {
    page.value = 0;
    load();
  }, 300);
});

function onCreated(product: Product) {
  showForm.value = false;
  freshId.value = product.id;
  toast('Producto registrado', `${product.name} con ${product.quantity} unidades.`);
  load();
  loadOverview();
}

function onImported(imported: ImportResult) {
  toast('Productos cargados', `${plural(imported.created, 'producto registrado', 'productos registrados')}.`);
  page.value = 0;
  load();
  loadOverview();
}

function onAssigned(product: Product) {
  supplierTarget.value = null;
  freshId.value = product.id;
  toast('Proveedor asignado', `${product.name}: ${supplierName(product.supplierId) ?? 'proveedor guardado'}.`);
  load();
}

function onLotRegistered(lot: Lot) {
  const name = lotTarget.value?.name ?? 'El producto';
  lotTarget.value = null;
  toast('Lote registrado', `${name}: ${plural(lot.remainingQuantity, 'unidad', 'unidades')} vencen el ${calendarDate(lot.expiresOn)}.`);
}

onMounted(() => {
  load();
  loadSuppliers();
  loadOverview();
  loadRates();
});
</script>

<template>
  <section class="page">
    <div class="hero">
      <div class="hero-copy">
        <h1 class="display">Inventario</h1>
        <p class="sub">
          Lo que tiene en el local y cuánto queda de cada producto. Un producto pasa a «bajo» cuando llega a su punto
          de reorden.
        </p>
        <div class="hero-actions">
          <button class="btn" @click="showForm = true">
            <Icon name="plus" :size="18" /> Producto
          </button>
          <button class="btn btn-ghost" @click="showImport = true">
            <Icon name="upload" :size="18" /> Cargar Excel
          </button>
        </div>
      </div>

      <div class="hero-figure" aria-live="polite">
        <span class="label">Productos en el local</span>
        <span v-if="!overview && !error" class="skeleton" style="width: 140px; height: 72px"></span>
        <template v-else-if="overview">
          <strong class="value figure">{{ overview.total }}</strong>
          <span v-if="overview.low" class="badge low">
            <Icon name="trend" :size="16" />
            {{ overview.low }} con stock bajo{{ overview.counted < overview.total ? ` en los primeros ${overview.counted}` : '' }}
          </span>
          <span v-else class="note">Ninguno llegó a su punto de reorden.</span>
        </template>
        <span v-else class="note">No pudimos contar el catálogo.</span>
      </div>
    </div>

    <section class="area">
      <header class="area-head">
        <h2 class="section-title">Catálogo</h2>
        <label class="search">
          <span class="visually-hidden">Buscar</span>
          <span class="search-icon"><Icon name="search" :size="18" /></span>
          <input v-model="query" type="search" placeholder="Buscar por nombre, código de barras o SKU" />
        </label>
      </header>

      <Transition name="reveal">
        <div v-if="error" class="error-box" role="alert">
          {{ error.message }}
          <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
        </div>
      </Transition>

      <div class="catalog" :class="{ busy: loading && result }" :aria-busy="loading">
        <div class="catalog-head" aria-hidden="true">
          <span>Producto</span><span class="centre">Stock</span><span class="right">Precio</span><span>Estado</span><span></span>
        </div>
        <ul v-if="!result && loading" class="rows">
          <li v-for="width in skeletonWidths" :key="width" class="row skeleton-row">
            <span class="what"><span class="skeleton" :style="{ width }"></span><span class="skeleton second" style="width: 40%"></span></span>
            <span class="skeleton" style="width: 52px; height: 40px"></span>
          </li>
        </ul>
        <ul v-else class="rows">
          <li v-for="product in result?.content ?? []" :key="product.id" class="row" :class="{ fresh: product.id === freshId }">
            <div class="what">
              <strong>{{ product.name }}</strong>
              <small class="sales">{{ salesLine(product) }}</small>
              <small class="ids">
                {{ product.sku }}<template v-if="product.barcode"> · {{ product.barcode }}</template> ·
                <span v-if="product.supplierId" class="supplier"><Icon name="truck" :size="14" /> {{ supplierName(product.supplierId) }}</span>
                <span v-else class="tag warn">Sin proveedor</span>
              </small>
            </div>
            <span class="qty-box stock" :title="`Stock actual de ${product.name}, se repone desde ${product.reorderPoint}`">{{ product.quantity }}</span>
            <span class="price">{{ money.format(product.price) }}</span>
            <span class="state">
              <span v-if="product.lowStock" class="badge low"><Icon name="trend" :size="14" /> Bajo</span>
              <span v-else class="badge ok">Normal</span>
            </span>
            <div class="row-actions">
              <button class="btn btn-quiet btn-sm" :aria-label="`Proveedor de ${product.name}`" @click="supplierTarget = product">
                <Icon name="users" :size="16" /> Proveedor
              </button>
              <button class="btn btn-quiet btn-sm" :aria-label="`Lote de ${product.name}`" @click="lotTarget = product">
                <Icon name="calendar" :size="16" /> Lote
              </button>
            </div>
          </li>
          <li v-if="!loading && result && result.content.length === 0" class="empty">
            <template v-if="query">No encontramos productos para «{{ query }}». Pruebe con parte del nombre o el código de barras.</template>
            <template v-else>Todavía no tiene productos. Regístrelos uno por uno o cárguelos desde un Excel.</template>
          </li>
        </ul>
      </div>

      <div v-if="result && result.totalPages > 1" class="pager">
        <button class="btn btn-ghost btn-sm" :disabled="page === 0" @click="page--; load()">Anterior</button>
        <span>Página {{ page + 1 }} de {{ result.totalPages }}</span>
        <button class="btn btn-ghost btn-sm" :disabled="page + 1 >= result.totalPages" @click="page++; load()">Siguiente</button>
      </div>
    </section>

    <Transition name="modal">
      <ProductFormDialog v-if="showForm && session.store" :store-id="session.store.id" @close="showForm = false" @created="onCreated" />
    </Transition>
    <Transition name="modal">
      <ImportProductsDialog v-if="showImport && session.store" :store-id="session.store.id" @close="showImport = false" @imported="onImported" />
    </Transition>
    <Transition name="modal">
      <AssignSupplierDialog
        v-if="supplierTarget && session.store"
        :store-id="session.store.id"
        :product="supplierTarget"
        :suppliers="suppliers"
        @close="supplierTarget = null"
        @assigned="onAssigned"
      />
    </Transition>
    <Transition name="modal">
      <RegisterLotDialog
        v-if="lotTarget && session.store"
        :store-id="session.store.id"
        :product="lotTarget"
        @close="lotTarget = null"
        @registered="onLotRegistered"
      />
    </Transition>
  </section>
</template>

<style scoped>
.area { display: grid; gap: 14px; align-content: start; }
.area-head {
  display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;
  padding-bottom: 12px; border-bottom: 1.5px solid var(--ink);
}
.hero-figure .badge { font-size: 15px; padding: 5px 14px; }

/* Search as a capsule field with its icon inside. */
.search { position: relative; flex: 1; max-width: 460px; min-width: 240px; }
.search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); pointer-events: none; color: var(--ink-soft); }
.search input {
  width: 100%; min-height: 46px; border: 1.5px solid var(--line-strong); border-radius: 999px; padding: 0 18px 0 44px;
  background: var(--paper); font-weight: 500; font-size: 15px;
  transition: border-color var(--duration-fast) ease, box-shadow var(--duration-fast) ease;
}
.search input::placeholder { color: var(--ink-faint); }
.search input:focus { outline: none; border-color: var(--ink); box-shadow: 0 0 0 4px rgb(142 212 98 / 45%); }

/* The catalog is a ruled list on the water, with the same furniture per product as Reposición. */
.catalog { display: grid; }
.catalog .rows { transition: opacity var(--duration-fast) ease; }
.catalog.busy .rows { opacity: 0.5; transition-delay: 120ms; }
.catalog-head, .row {
  display: grid; grid-template-columns: minmax(0, 1fr) 64px 96px 110px 236px; align-items: center; gap: 18px;
}
.catalog-head {
  padding: 4px 0 10px; color: var(--ink-soft); font-size: 12px; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.06em; border-bottom: 1px solid var(--line);
}
.catalog-head .right { text-align: right; }
.catalog-head .centre { text-align: center; }
.row .qty-box { justify-self: center; }
.rows { list-style: none; margin: 0; padding: 0; display: grid; }
.row { padding: 14px 0; border-bottom: 1px solid var(--line); }
.row:last-child { border-bottom: 0; }
.what { display: grid; gap: 3px; min-width: 0; }
.what strong { font-weight: 800; font-size: 16px; letter-spacing: -0.01em; }
.what .sales { color: var(--ink); font-size: 14px; font-weight: 600; }
.what .ids { color: var(--ink-soft); font-size: 13px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.supplier { display: inline-flex; align-items: center; gap: 4px; color: var(--ink); font-weight: 600; }
.price { text-align: right; font-weight: 700; font-variant-numeric: proportional-nums; }
.row-actions { display: flex; gap: 6px; justify-content: flex-end; }
.skeleton-row { grid-template-columns: minmax(0, 1fr) auto; }
.skeleton.second { margin-top: 8px; height: 10px; }
.empty { text-align: center; color: var(--ink-soft); padding: 36px 18px; list-style: none; }
.pager { display: flex; gap: 12px; align-items: center; justify-content: flex-end; color: var(--ink-soft); font-size: 14px; font-weight: 600; }
/* The row that was just created holds a highlight long enough to be found, then settles. */
.row.fresh { animation: fresh 2s ease; }
@keyframes fresh { 0%, 35% { background-color: var(--land-soft); } }
@media (max-width: 900px) {
  .search { max-width: none; min-width: 0; flex-basis: 100%; }
  /* On a phone the title sits on the land: secondary text takes the ink, never grey on green. */
  .hero-copy .sub { color: var(--ink); }
}
@media (max-width: 760px) {
  .catalog-head { display: none; }
  .row { grid-template-columns: auto auto 1fr; gap: 10px 12px; }
  .row .what { grid-column: 1 / -1; }
  .row .price { text-align: left; }
  .row-actions { grid-column: 1 / -1; justify-content: flex-start; }
}
@media (prefers-reduced-motion: reduce) { .row.fresh { animation-duration: 0.8s; } }
</style>
