<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ApiError } from '../api/http';
import { listMyStores, listMySuppliers } from '../api/repone';
import type { StoreAccess, SupplierAccess } from '../api/types';
import { chooseStore, chooseSupplier, session, signOut } from '../session/session';
import CoastBackdrop from '../ui/CoastBackdrop.vue';
import Icon from '../ui/Icon.vue';

const router = useRouter();
const loading = ref(true);
const error = ref<ApiError | null>(null);

const roleLabel: Record<string, string> = { OWNER: 'Dueño', CLERK: 'Encargado', EXECUTIVE: 'Ejecutivo de cuenta' };

const stores = computed(() => session.stores);
const suppliers = computed(() => session.suppliers);
const firstName = computed(() => (session.user?.fullName ?? '').split(' ')[0]);
const nothing = computed(() => stores.value.length === 0 && suppliers.value.length === 0);
const subtitle = computed(() =>
  suppliers.value.length > 0 && stores.value.length > 0
    ? 'Elija el local o la distribuidora con la que va a trabajar.'
    : suppliers.value.length > 0
      ? 'Elija la distribuidora con la que va a trabajar.'
      : 'Elija el local con el que va a trabajar.',
);

onMounted(async () => {
  const [storesResult, suppliersResult] = await Promise.allSettled([listMyStores(), listMySuppliers()]);
  if (storesResult.status === 'fulfilled') session.stores = storesResult.value;
  if (suppliersResult.status === 'fulfilled') session.suppliers = suppliersResult.value;
  if (storesResult.status === 'rejected' && suppliersResult.status === 'rejected') {
    error.value = storesResult.reason instanceof ApiError ? storesResult.reason : null;
    if (!session.token) await router.push('/login');
  }
  loading.value = false;
  // A distributor executive with a single distributor goes straight to its workspace.
  if (session.stores.length === 0 && session.suppliers.length === 1) await enterSupplier(session.suppliers[0], true);
});

async function enterStore(store: StoreAccess) {
  chooseStore(store);
  await router.push('/home');
}

async function enterSupplier(supplier: SupplierAccess, replace = false) {
  chooseSupplier(supplier);
  if (replace) await router.replace('/distributor/rotation');
  else await router.push('/distributor/rotation');
}

async function leave() {
  signOut();
  await router.push('/login');
}
</script>

<template>
  <main class="workspaces">
    <CoastBackdrop />
    <header class="bar">
      <div class="mark">
        <svg viewBox="0 0 40 32" width="40" height="32" aria-hidden="true">
          <path d="M6 18C3 10 9 3 18 4c7 .8 9 4 15 3 5-.8 6 6 2 10-5 5-3 12-11 12-6 0-6-4-11-5S8 23 6 18Z" />
        </svg>
        Repone
      </div>
      <button class="btn btn-ghost btn-sm" @click="leave"><Icon name="logout" :size="16" /> Cerrar sesión</button>
    </header>

    <div class="content">
      <h1 class="display">Hola, {{ firstName }}.</h1>
      <p class="sub">{{ subtitle }}</p>

      <ul v-if="loading" class="list" aria-busy="true" aria-label="Cargando sus espacios de trabajo">
        <li v-for="n in 2" :key="n" class="option placeholder">
          <span class="skeleton" style="width: 40%; height: 16px"></span>
          <span class="skeleton" style="width: 60%"></span>
        </li>
      </ul>
      <div v-else-if="error" class="error-box">{{ error.message }}</div>
      <p v-else-if="nothing" class="sub">Su usuario todavía no tiene locales ni distribuidoras asignados.</p>
      <template v-else>
        <section v-if="stores.length" class="group">
          <h2 v-if="suppliers.length" class="section-title">Sus locales</h2>
          <ul class="list">
            <li v-for="(store, index) in stores" :key="store.id" class="item" :style="{ animationDelay: `${index * 50}ms` }">
              <button class="option" @click="enterStore(store)">
                <span class="badge-icon land"><Icon name="store" :size="22" /></span>
                <span class="text">
                  <span class="name">{{ store.name }}</span>
                  <span class="meta">{{ store.zone }} · {{ roleLabel[store.role] ?? store.role }}</span>
                </span>
                <span class="go"><Icon name="arrow" :size="18" /></span>
              </button>
            </li>
          </ul>
        </section>
        <section v-if="suppliers.length" class="group">
          <h2 v-if="stores.length" class="section-title">Distribuidoras</h2>
          <ul class="list">
            <li
              v-for="(supplier, index) in suppliers"
              :key="supplier.id"
              class="item"
              :style="{ animationDelay: `${(stores.length + index) * 50}ms` }"
            >
              <button class="option" @click="enterSupplier(supplier)">
                <span class="badge-icon pond"><Icon name="truck" :size="22" /></span>
                <span class="text">
                  <span class="name">{{ supplier.name }}</span>
                  <span class="meta">Distribuidora · {{ roleLabel[supplier.role] ?? supplier.role }}</span>
                </span>
                <span class="go"><Icon name="arrow" :size="18" /></span>
              </button>
            </li>
          </ul>
        </section>
      </template>
    </div>
  </main>
</template>

<style scoped>
.workspaces { position: relative; isolation: isolate; min-height: 100vh; padding: 22px clamp(18px, 6vw, 104px) 64px; }
.bar { display: flex; justify-content: space-between; align-items: center; }
.mark { display: inline-flex; align-items: center; gap: 10px; font-weight: 800; font-size: 24px; letter-spacing: -0.04em; }
.mark path { fill: var(--land); stroke: var(--ink); stroke-width: 1.5; }
.content { max-width: 620px; padding-top: 9vh; display: grid; gap: 18px; }
.content .display { font-size: 72px; }
.group { display: grid; gap: 10px; margin-top: 10px; }
.list { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
.option {
  width: 100%; display: flex; align-items: center; gap: 16px; padding: 12px 12px 12px 12px; text-align: left;
  min-height: 80px; border-radius: 999px; border: 1.5px solid var(--ink); background: var(--paper);
  transition: transform var(--duration-press) var(--ease-out), background-color var(--duration-fast) ease;
}
.option:active { transform: scale(0.98); }
.placeholder { display: grid; gap: 10px; padding: 24px 30px; border-radius: 999px; border: 1.5px solid var(--line); background: var(--paper); }
.badge-icon { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; border: 1.5px solid var(--ink); flex: none; }
.badge-icon.land { background: var(--land); }
.badge-icon.pond { background: var(--pond); }
.text { display: grid; gap: 2px; flex: 1; min-width: 0; }
.name { font-weight: 800; font-size: 20px; letter-spacing: -0.02em; }
.meta { color: var(--ink-soft); font-size: 15px; font-weight: 600; }
.go {
  display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--ink); color: var(--water);
  flex: none; transition: transform var(--duration-base) var(--ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .option:hover { background: var(--water); }
  .option:hover .go { transform: translateX(3px); }
}
.item { animation: rise 300ms var(--ease-out) both; }
@keyframes rise { from { opacity: 0; transform: translateY(6px); } }
@media (max-width: 900px) {
  .content { padding-top: 6vh; }
  .content .display { font-size: 48px; }
  .name { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .option:active, .option:hover .go { transform: none; }
  .item { animation-name: fade; }
  @keyframes fade { from { opacity: 0; } }
}
</style>
