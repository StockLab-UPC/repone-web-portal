<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { ApiError } from '../../api/http';
import { listProducts, registerSale } from '../../api/repone';
import type { Product, NewSale, Sale } from '../../api/types';
import { session } from '../../session/session';
import { money } from '../../utils/format';
import { toast } from '../../components/toast';
import Icon from '../../ui/Icon.vue';

const storeId = session.store!.id;
const key = `repone.sale.attempt.${session.user!.id}.${storeId}`;
const input = ref<HTMLInputElement | null>(null);
const query = ref('');
const products = ref<Product[]>([]);
const cart = ref<{ product: Product; quantity: number }[]>([]);
const page = ref(0);
const totalPages = ref(0);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const searchError = ref('');
const completed = ref<Sale | null>(null);
const attempt = ref<NewSale | null>(null);
try {
  const saved = sessionStorage.getItem(key);
  if (saved) attempt.value = JSON.parse(saved) as NewSale;
} catch { /* browser storage unavailable */ }
let requestVersion = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const total = computed(() => cart.value.reduce((sum, line) => sum + Math.round(line.product.price * 100) * line.quantity, 0) / 100);
const quantity = computed(() => cart.value.reduce((sum, line) => sum + line.quantity, 0));
const locked = computed(() => !!attempt.value || saving.value);

function message(e: unknown) {
  return e instanceof ApiError ? e.message + (e.correlationId ? ' · Código: ' + e.correlationId : '') : 'No se pudo completar la operación.';
}
async function search(target = 0, scan = false) {
  const version = ++requestVersion;
  const term = query.value.trim();
  loading.value = true;
  searchError.value = '';
  try {
    const result = await listProducts(storeId, term, target, 30);
    if (version !== requestVersion) return;
    products.value = result.content;
    page.value = result.page;
    totalPages.value = result.totalPages;
    if (scan && term) {
      const matches = result.content.filter(p => p.barcode === term || p.sku.toLowerCase() === term.toLowerCase());
      if (matches.length === 1) {
        add(matches[0]!);
        query.value = '';
        input.value?.focus();
      } else if (!matches.length) searchError.value = 'No se encontró un código exacto. Seleccione un producto de la lista.';
      else searchError.value = 'Hay más de una coincidencia. Seleccione el producto correcto.';
    }
  } catch (e) {
    if (version === requestVersion) searchError.value = message(e);
  } finally {
    if (version === requestVersion) loading.value = false;
  }
}
function scan() {
  clearTimeout(timer);
  void search(0, true);
}
watch(query, () => {
  clearTimeout(timer);
  requestVersion++;
  timer = setTimeout(() => void search(), 250);
});
function add(product: Product) {
  if (locked.value) return;
  error.value = '';
  completed.value = null;
  const line = cart.value.find(l => l.product.id === product.id);
  if ((line?.quantity ?? 0) >= product.quantity) { error.value = 'No hay más stock disponible de ' + product.name; return; }
  if (line) { line.product = product; line.quantity++; }
  else cart.value.push({ product, quantity: 1 });
}
function change(id: string, delta: number) {
  if (locked.value) return;
  const line = cart.value.find(l => l.product.id === id);
  if (!line) return;
  if (delta > 0 && line.quantity >= line.product.quantity) { error.value = 'Stock insuficiente.'; return; }
  line.quantity += delta;
  if (line.quantity <= 0) cart.value = cart.value.filter(l => l.product.id !== id);
}
async function confirm() {
  if (saving.value || (!attempt.value && !cart.value.length)) return;
  error.value = '';
  if (!attempt.value) {
    attempt.value = {
      clientSaleId: crypto.randomUUID(), soldAt: new Date().toISOString(),
      lines: cart.value.map(l => ({ productId: l.product.id, quantity: l.quantity, unitPrice: l.product.price })),
    };
    try { sessionStorage.setItem(key, JSON.stringify(attempt.value)); } catch { /* retry remains possible in this view */ }
  }
  saving.value = true;
  try {
    completed.value = await registerSale(storeId, attempt.value);
    attempt.value = null;
    try { sessionStorage.removeItem(key); } catch { /* no storage */ }
    cart.value = [];
    toast('Venta registrada', 'El inventario se actualizó correctamente.');
    await search();
    input.value?.focus();
  } catch (e) {
    error.value = message(e);
    // A business rejection is definitive. A transport/server failure may hide a committed sale.
    if (e instanceof ApiError && [400, 409, 422].includes(e.status)) {
      attempt.value = null;
      try { sessionStorage.removeItem(key); } catch { /* no storage */ }
      await search();
    } else error.value += ' Reintente la misma operación para evitar cobrar dos veces.';
  } finally { saving.value = false; }
}
onMounted(() => { void search(); input.value?.focus(); });
onBeforeUnmount(() => { clearTimeout(timer); requestVersion++; });
</script>

<template>
  <section class="page">
    <div class="hero">
      <div class="hero-copy">
        <h1 class="display">Nueva venta.</h1>
        <p class="sub">Busque productos, escanee su código con un lector USB y confirme la venta.</p>
        <RouterLink class="btn btn-ghost" to="/home">Ver resumen del día</RouterLink>
      </div>
      <div class="hero-figure">
        <span class="label">Total de la venta</span>
        <strong class="value figure">{{ money(total) }}</strong>
        <span class="note">{{ quantity }} unidades</span>
      </div>
    </div>
    <div v-if="completed" class="sale-success" role="status">Venta registrada: {{ money(completed.total) }} · {{ completed.saleId }}</div>
    <div v-if="error" class="error-box" role="alert">{{ error }}</div>
    <div v-if="attempt" class="sale-pending" role="status">
      Hay una confirmación pendiente de verificar. Reintente con el mismo identificador; no cree otra venta.
      <button class="btn btn-sm" :disabled="saving" @click="confirm">{{ saving ? 'Confirmando…' : 'Reintentar confirmación' }}</button>
    </div>
    <div class="sale-grid">
      <section class="area">
        <h2 class="section-title">Productos</h2>
        <form class="sale-search" @submit.prevent="scan">
          <label class="visually-hidden" for="sale-search">Nombre o código de barras</label>
          <input id="sale-search" ref="input" v-model="query" :disabled="locked" placeholder="Nombre, SKU o código de barras" autocomplete="off" />
          <button class="btn btn-sm" type="submit" :disabled="locked"><Icon name="search" :size="18"/> Buscar código</button>
        </form>
        <p class="muted">El lector USB debe escribir el código y enviar Enter.</p>
        <div v-if="searchError" class="error-box">{{ searchError }}</div>
        <p v-if="loading" class="muted">Consultando…</p>
        <p v-else-if="!products.length" class="muted">No se encontraron productos.</p>
        <ul v-else class="sale-list">
          <li v-for="product in products" :key="product.id">
            <div><strong>{{ product.name }}</strong><small>{{ product.sku }} · Stock: {{ product.quantity }} · {{ money(product.price) }}</small></div>
            <button class="btn btn-sm btn-ghost" :disabled="locked || product.quantity <= 0" @click="add(product)">Añadir</button>
          </li>
        </ul>
        <div class="sale-actions" v-if="totalPages > 1">
          <button class="btn btn-sm btn-ghost" :disabled="loading || page === 0" @click="search(page - 1)">Anterior</button>
          <span>{{ page + 1 }} / {{ totalPages }}</span>
          <button class="btn btn-sm btn-ghost" :disabled="loading || page + 1 >= totalPages" @click="search(page + 1)">Siguiente</button>
        </div>
      </section>
      <section class="area">
        <h2 class="section-title">Venta actual</h2>
        <p v-if="!cart.length" class="muted">Agregue un producto para comenzar.</p>
        <ul v-else class="sale-list">
          <li v-for="line in cart" :key="line.product.id">
            <div><strong>{{ line.product.name }}</strong><small>{{ money(line.product.price) }} × {{ line.quantity }} = {{ money(line.product.price * line.quantity) }}</small></div>
            <div class="sale-actions">
              <button class="btn btn-sm btn-ghost" :disabled="locked" :aria-label="'Quitar una unidad de ' + line.product.name" @click="change(line.product.id, -1)">−</button>
              <span>{{ line.quantity }}</span>
              <button class="btn btn-sm btn-ghost" :disabled="locked || line.quantity >= line.product.quantity" :aria-label="'Añadir una unidad de ' + line.product.name" @click="change(line.product.id, 1)">+</button>
            </div>
          </li>
        </ul>
        <div class="sale-actions">
          <button class="btn btn-ghost" :disabled="locked || !cart.length" @click="cart = []">Vaciar</button>
          <button class="btn" :disabled="locked || !cart.length" @click="confirm"><Icon name="check" :size="18"/> Confirmar venta</button>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
.sale-grid { display:grid; grid-template-columns: 1.2fr 1fr; gap: 32px; }
.sale-search,.sale-actions { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.sale-search input { flex:1; min-width:180px; border:1.5px solid var(--ink); background:var(--paper); border-radius:12px; padding:12px; font:inherit; }
.sale-list { list-style:none; padding:0; margin:12px 0; border-top:1px solid var(--line); }
.sale-list li { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:12px 0; border-bottom:1px solid var(--line); }
.sale-list li > div:first-child { display:grid; gap:4px; }
.sale-list small { color:var(--ink-soft); }
.sale-success,.sale-pending { padding:14px; border:1px solid var(--ink); border-radius:10px; margin:12px 0; background:var(--paper); overflow-wrap:anywhere; }
@media(max-width:760px){ .sale-grid { grid-template-columns:1fr; gap:20px; } }
</style>
