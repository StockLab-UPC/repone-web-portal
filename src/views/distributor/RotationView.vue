<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { ApiError } from '../../api/http';
import { getRotation, listPortfolioStores } from '../../api/repone';
import type { PortfolioStore, Rotation, StoreAtRisk } from '../../api/types';
import { session } from '../../session/session';
import { calendarDate, decimal, money, plural } from '../../utils/format';
import Icon from '../../ui/Icon.vue';
import { lobe } from '../../ui/coast';

const WEEK_OPTIONS = [4, 8, 12];
// Zones are land: a ramp of greens from the busiest to the quietest, never the attention colours.
const LAND_RAMP = ['#8ed462', '#a9df85', '#c3e9a8', '#dcf2cc'];

const weeks = ref(4);
const rotation = ref<Rotation | null>(null);
const portfolio = ref<PortfolioStore[] | null>(null);
const loading = ref(true);
const error = ref<ApiError | null>(null);
const selectedZone = ref<string | null>(null);

const maxWeekly = computed(() => Math.max(1, ...(rotation.value?.zones.map((zone) => zone.weeklyUnits) ?? [])));
const totalUnits = computed(() => rotation.value?.zones.reduce((sum, zone) => sum + zone.unitsSold, 0) ?? 0);
const totalRevenue = computed(() => rotation.value?.zones.reduce((sum, zone) => sum + zone.revenue, 0) ?? 0);
const storeCount = computed(
  () => portfolio.value?.length ?? rotation.value?.zones.reduce((sum, zone) => sum + zone.stores, 0) ?? 0,
);

// On a phone the islands stack vertically, and the stores at risk are listed under each one.
const narrow = ref(false);
const narrowQuery = window.matchMedia('(max-width: 900px)');
const syncNarrow = () => (narrow.value = narrowQuery.matches);
syncNarrow();
narrowQuery.addEventListener('change', syncNarrow);
onBeforeUnmount(() => narrowQuery.removeEventListener('change', syncNarrow));

/** Rotation on one fixed ramp: an island's area grows with its weekly units. */
const radiusFor = (weekly: number) => 95 + 150 * Math.sqrt(weekly / maxWeekly.value);
const noise = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

interface Island {
  zone: string;
  weekly: number;
  stores: number;
  fill: string;
  x: number;
  y: number;
  r: number;
  path: string;
  pins: { store: StoreAtRisk; left: number; top: number; anchor: 'left' | 'center' | 'right' }[];
  risks: StoreAtRisk[];
}

const atlas = computed(() => {
  const zones = rotation.value?.zones ?? [];
  const width = narrow.value ? 600 : 1000;
  let radii = zones.map((zone) => radiusFor(zone.weeklyUnits));
  let height = 640;
  const centres: { x: number; y: number }[] = [];
  if (narrow.value) {
    let y = 30;
    radii = radii.map((r) => Math.min(r, 250));
    radii.forEach((r) => {
      centres.push({ x: 300, y: y + r });
      y += 2 * r + 50;
    });
    height = Math.max(y, 200);
  } else {
    const room = 1000 - 60 - 40 * Math.max(0, zones.length - 1);
    const needed = radii.reduce((sum, r) => sum + 2 * r, 0);
    if (needed > room) radii = radii.map((r) => (r * room) / needed);
    let x = (1000 - radii.reduce((sum, r) => sum + 2 * r, 0) - 40 * Math.max(0, zones.length - 1)) / 2;
    radii.forEach((r, index) => {
      centres.push({ x: x + r, y: 370 + (index % 2 === 0 ? -20 : 25) });
      x += 2 * r + 40;
    });
  }
  const islands: Island[] = zones.map((zone, index) => {
    const r = radii[index];
    const { x, y } = centres[index];
    const coast = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => r * (0.8 + 0.32 * noise(index + 1, k + 1)));
    const risks = (rotation.value?.storesAtRisk ?? []).filter((store) => store.zone === zone.zone);
    // Landmarks for the stores at risk: north coast, south coast, then one on the land under the
    // figures. Urgent ones (coral or sun) are pinned first, so nothing at risk is left off the map.
    const urgent = risks.filter((store) => coverClass(store) !== 'ok');
    const pinned = (urgent.length ? urgent : risks).slice(0, 3);
    const spots = [
      { dx: 0, dy: -r * 0.92 },
      { dx: 0, dy: r * 0.92 },
      { dx: 0, dy: r * 0.6 },
    ];
    const pins = pinned.map((store, k) => {
      const px = x + spots[k].dx;
      const left = (px / width) * 100;
      return {
        store,
        left,
        top: ((y + spots[k].dy) / height) * 100,
        anchor: (left < 22 ? 'left' : left > 78 ? 'right' : 'center') as 'left' | 'center' | 'right',
      };
    });
    return {
      zone: zone.zone,
      weekly: zone.weeklyUnits,
      stores: zone.stores,
      fill: LAND_RAMP[Math.min(index, LAND_RAMP.length - 1)],
      x,
      y,
      r,
      path: lobe({ cx: x, cy: y, radii: coast as never, turn: 0.35 * index }),
      pins,
      risks,
    };
  });
  return { width, height, islands };
});

const visibleRisk = computed(() =>
  (rotation.value?.storesAtRisk ?? []).filter((store) => !selectedZone.value || store.zone === selectedZone.value),
);
const maxProductWeekly = computed(() => Math.max(1, ...(rotation.value?.products.map((product) => product.weeklyUnits) ?? [])));

async function load() {
  const supplierId = session.supplier!.id;
  loading.value = true;
  error.value = null;
  try {
    rotation.value = await getRotation(supplierId, weeks.value);
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    loading.value = false;
  }
}

async function loadPortfolio() {
  try {
    portfolio.value = await listPortfolioStores(session.supplier!.id);
  } catch {
    portfolio.value = null;
  }
}

function coverText(store: StoreAtRisk): string {
  if (store.stock <= 0) return 'Sin stock';
  if (!store.dailyUnits) return 'Sin ventas recientes';
  const days = Math.floor(store.daysOfCover);
  return days <= 0 ? 'Se acaba hoy' : `Alcanza para ${plural(days, 'día')}`;
}

/** Long zone names wrap in two balanced lines so they stay on their own land. */
function nameLines(zone: string): string[] {
  const words = zone.split(' ');
  if (zone.length <= 14 || words.length < 2) return [zone];
  let best = [zone];
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      best = [a, b];
      bestDiff = diff;
    }
  }
  return best;
}

function pinText(store: StoreAtRisk): string {
  const product = store.productName.split(' ').slice(0, 2).join(' ');
  if (store.stock <= 0) return `${store.storeName} · ${product} · sin stock`;
  const days = Math.floor(store.daysOfCover);
  return `${store.storeName} · ${product} · ${days <= 0 ? 'hoy' : plural(days, 'día')}`;
}

function coverClass(store: StoreAtRisk): string {
  if (store.stock <= 0 || store.daysOfCover < 2) return 'low';
  if (store.daysOfCover < 5) return 'amber';
  return 'ok';
}

function selectZone(zone: string) {
  selectedZone.value = selectedZone.value === zone ? null : zone;
}

function changeWeeks(next: number) {
  if (weeks.value === next) return;
  weeks.value = next;
  load();
}

onMounted(() => {
  load();
  loadPortfolio();
});
</script>

<template>
  <section class="page">
    <div class="hero atlas-hero">
      <div class="hero-copy">
        <h1 class="display">Rotación<br />por zona</h1>
        <p class="sub">
          Qué tan rápido salen sus productos en los locales que autorizaron a {{ session.supplier?.name }}.
          <template v-if="rotation">Del {{ calendarDate(rotation.from) }} al {{ calendarDate(rotation.to) }}.</template>
        </p>
        <div class="chips" role="group" aria-label="Periodo">
          <button
            v-for="option in WEEK_OPTIONS"
            :key="option"
            class="chip"
            :aria-pressed="weeks === option"
            @click="changeWeeks(option)"
          >
            {{ option }} semanas
          </button>
        </div>
        <p class="legend"><Icon name="info" :size="16" /> El tamaño de cada zona sigue sus unidades por semana. Toque una zona para ver sus locales.</p>
      </div>

      <div class="atlas" aria-live="polite">
        <div class="atlas-label">
          <span v-if="loading && !rotation" class="skeleton" style="width: 160px; height: 56px"></span>
          <template v-else-if="rotation">
            <strong class="figure">{{ totalUnits.toLocaleString('es-PE') }}</strong>
            <span>unidades vendidas · {{ money(totalRevenue) }} en {{ plural(storeCount, 'local', 'locales') }}</span>
          </template>
        </div>
        <Transition name="reveal">
          <div v-if="error" class="error-box" role="alert">
            {{ error.message }}
            <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
          </div>
        </Transition>
        <p v-if="rotation && !rotation.zones.length" class="empty-note">Todavía no hay ventas de sus productos en los locales de su cartera.</p>
        <div v-else-if="rotation" class="map" :style="{ aspectRatio: `${atlas.width} / ${atlas.height}` }">
          <svg :viewBox="`0 0 ${atlas.width} ${atlas.height}`" preserveAspectRatio="xMidYMid meet" role="img" :aria-label="`Mapa de ${rotation.zones.length} zonas`">
            <g v-for="island in atlas.islands" :key="island.zone">
              <path
                class="zone"
                :class="{ selected: selectedZone === island.zone, faded: selectedZone && selectedZone !== island.zone }"
                :style="{ fill: island.fill }"
                :d="island.path"
                tabindex="0"
                role="button"
                :aria-pressed="selectedZone === island.zone"
                :aria-label="`${island.zone}: ${decimal(island.weekly)} unidades por semana, ${plural(island.stores, 'local', 'locales')}`"
                @click="selectZone(island.zone)"
                @keydown.enter.prevent="selectZone(island.zone)"
                @keydown.space.prevent="selectZone(island.zone)"
              />
              <text :x="island.x" :y="island.y - 16 - (nameLines(island.zone).length - 1) * 30" text-anchor="middle" class="zone-name">
                <tspan v-for="(line, i) in nameLines(island.zone)" :key="line" :x="island.x" :dy="i === 0 ? 0 : 30">{{ line }}</tspan>
              </text>
              <text :x="island.x" :y="island.y + 38" text-anchor="middle" class="zone-figure">{{ decimal(island.weekly) }}</text>
              <text :x="island.x" :y="island.y + 72" text-anchor="middle" class="zone-note">por semana · {{ plural(island.stores, 'local', 'locales') }}</text>
            </g>
          </svg>
          <template v-if="!narrow">
            <template v-for="island in atlas.islands" :key="`${island.zone}-pins`">
              <span
                v-for="pin in island.pins"
                :key="`${pin.store.storeId}-${pin.store.productId}`"
                class="pin"
                :class="[coverClass(pin.store), `anchor-${pin.anchor}`]"
                :style="{ left: `${pin.left}%`, top: `${pin.top}%` }"
              >
                {{ pinText(pin.store) }}
              </span>
            </template>
          </template>
        </div>
        <div v-if="rotation && narrow" class="pin-list">
          <template v-for="island in atlas.islands" :key="`${island.zone}-list`">
            <span v-for="store in island.risks.slice(0, 3)" :key="`${store.storeId}-${store.productId}`" class="pin static" :class="coverClass(store)">
              {{ pinText(store) }}
            </span>
          </template>
        </div>
      </div>
    </div>

    <div class="columns">
      <section class="area">
        <header class="area-head">
          <h2 class="section-title">Locales por quedarse sin stock</h2>
          <button v-if="selectedZone" class="btn btn-quiet btn-sm" @click="selectedZone = null">
            <Icon name="x" :size="16" /> {{ selectedZone }}
          </button>
        </header>
        <div v-if="loading && !rotation" class="rows"><span v-for="n in 3" :key="n" class="skeleton" style="height: 18px"></span></div>
        <p v-else-if="!visibleRisk.length" class="empty-note">Ningún local de {{ selectedZone ?? 'su cartera' }} está por quedarse sin sus productos.</p>
        <ul v-else class="items">
          <li v-for="store in visibleRisk" :key="`${store.storeId}-${store.productId}`">
            <div class="what">
              <strong>{{ store.storeName }}</strong>
              <small>{{ store.productName }} · {{ store.zone }} · vende {{ decimal(store.dailyUnits) }} por día</small>
            </div>
            <span class="qty-box stock" :title="`Stock de ${store.productName}`">{{ store.stock }}</span>
            <span class="badge" :class="coverClass(store)">{{ coverText(store) }}</span>
          </li>
        </ul>
      </section>

      <section class="area">
        <header class="area-head">
          <h2 class="section-title">Sus productos</h2>
          <span class="muted small">Unidades por semana</span>
        </header>
        <div v-if="loading && !rotation" class="rows"><span v-for="n in 3" :key="n" class="skeleton" style="height: 18px"></span></div>
        <ul v-else-if="rotation?.products.length" class="items products">
          <li v-for="product in rotation.products" :key="product.sku">
            <div class="what">
              <strong>{{ product.productName }}</strong>
              <small>{{ product.sku }} · {{ product.unitsSold.toLocaleString('es-PE') }} unidades</small>
              <span
                class="bar"
                :style="{
                  width: `${Math.max(6, (product.weeklyUnits / maxProductWeekly) * 100)}%`,
                  height: `${4 + 8 * (product.weeklyUnits / maxProductWeekly)}px`,
                }"
                aria-hidden="true"
              ></span>
            </div>
            <strong class="weekly">{{ decimal(product.weeklyUnits) }}</strong>
          </li>
        </ul>
        <p v-else-if="rotation" class="empty-note">Sin ventas en este periodo.</p>
      </section>
    </div>
  </section>
</template>

<style scoped>
.small { font-size: 13px; }
.atlas-hero { grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); align-items: start; min-height: 0; }
.atlas-hero .hero-copy { padding-top: 40px; }
.legend { display: flex; gap: 8px; align-items: flex-start; margin: 4px 0 0; font-size: 14px; font-weight: 600; color: var(--ink-soft); max-width: 40ch; }
.atlas { position: relative; display: grid; gap: 4px; }
/* The total is printed on the map like the title block of a guide map. */
.atlas-label { display: grid; gap: 2px; justify-items: start; padding: 18px 0 0 13%; color: var(--ink); }
.atlas-label .figure { font-size: 72px; }
.atlas-label span { font-size: 15px; font-weight: 700; }
.map { position: relative; width: 100%; }
.map svg { width: 100%; height: 100%; display: block; overflow: visible; }
.zone {
  stroke: var(--ink); stroke-width: 2; cursor: pointer; transform-box: fill-box; transform-origin: center;
  transition: transform var(--duration-press) var(--ease-out), opacity var(--duration-base) ease;
}
.zone:active { transform: scale(0.985); }
.zone:focus-visible { outline: none; stroke-width: 5; }
.zone.selected { stroke-width: 4.5; }
.zone.faded { opacity: 0.4; }
.zone-name { font-weight: 800; font-size: 28px; letter-spacing: -0.02em; fill: var(--ink); pointer-events: none; }
.zone-figure { font-weight: 800; font-size: 56px; letter-spacing: -0.035em; fill: var(--ink); pointer-events: none; }
.zone-note { font-weight: 700; font-size: 20px; fill: var(--ink); pointer-events: none; }
/* Stores at risk sit on the coast of their zone, like the landmark capsules of a guide map. */
.pin {
  position: absolute; padding: 5px 12px; border-radius: 999px; white-space: nowrap;
  border: 1.5px solid var(--ink); font-size: 12.5px; font-weight: 800; pointer-events: none; background: var(--paper);
}
.pin.anchor-center { transform: translate(-50%, -50%); }
.pin.anchor-left { transform: translate(-12%, -50%); }
.pin.anchor-right { transform: translate(-88%, -50%); }
.pin.low { background: var(--coral); }
.pin.amber { background: var(--sun); }
.pin.ok { background: var(--paper); }
.pin-list { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 0 4px 6px; }
.pin.static { position: static; transform: none; white-space: normal; }
.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 40px; }
.area { display: grid; gap: 6px; align-content: start; }
.area-head {
  display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap;
  padding-bottom: 10px; border-bottom: 1.5px solid var(--ink);
}
.rows { display: grid; gap: 16px; padding: 14px 0; }
.items { list-style: none; margin: 0; padding: 0; display: grid; }
.items li { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--line); }
.items li:last-child { border-bottom: 0; }
.what { display: grid; gap: 3px; min-width: 0; flex: 1; }
.what strong { font-weight: 700; font-size: 16px; letter-spacing: -0.01em; }
.what small { color: var(--ink-soft); font-size: 14px; }
.bar { display: block; margin-top: 6px; border-radius: 999px; background: var(--pond); }
.weekly { font-size: 22px; font-weight: 800; letter-spacing: -0.03em; min-width: 56px; text-align: right; }
@media (max-width: 900px) {
  .atlas-hero { grid-template-columns: minmax(0, 1fr); }
  .atlas-hero .hero-copy { padding-top: 0; }
  /* On a phone the map gets its own pond of water behind the islands. */
  .atlas { background: var(--pond); border-radius: 56px 72px 60px 84px / 64px 56px 80px 60px; padding: 8px 16px 20px; }
  .atlas-label { padding: 18px 10px 4px; }
  .atlas-label .figure { font-size: 56px; }
  .zone-name { font-size: 34px; }
  .zone-figure { font-size: 64px; }
  .zone-note { font-size: 24px; }
}
@media (max-width: 640px) {
  .items li { display: grid; grid-template-columns: auto 1fr; gap: 8px 12px; justify-items: start; align-items: center; }
  .items li .what { grid-column: 1 / -1; }
  .products li { grid-template-columns: 1fr auto; }
  .products li .what { grid-column: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .zone:active { transform: none; }
}
</style>
