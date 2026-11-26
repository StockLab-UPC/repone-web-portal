<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ApiError } from '../../api/http';
import { createStoreSupplier, linkPlatformSupplier, listStoreSuppliers, listSupplierDirectory } from '../../api/repone';
import type { DirectorySupplier, Supplier } from '../../api/types';
import AppDialog from '../../components/AppDialog.vue';
import { toast } from '../../components/toast';
import { session } from '../../session/session';
import Icon from '../../ui/Icon.vue';

const suppliers = ref<Supplier[]>([]);
const directory = ref<DirectorySupplier[]>([]);
const loading = ref(true);
const error = ref<ApiError | null>(null);
const freshId = ref<string | null>(null);

const showCreate = ref(false);
const form = reactive({ name: '', contact: '', phone: '' });
const showLink = ref(false);
const selectedDistributor = ref('');
const saving = ref(false);
const dialogError = ref<string | null>(null);

const onRepone = computed(() => suppliers.value.filter((supplier) => supplier.registered).length);
const byWhatsApp = computed(() => suppliers.value.length - onRepone.value);

const storeId = () => session.store!.id;

async function load() {
  loading.value = true;
  error.value = null;
  try {
    suppliers.value = await listStoreSuppliers(storeId());
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    loading.value = false;
  }
  try {
    directory.value = await listSupplierDirectory(storeId());
  } catch {
    directory.value = [];
  }
}

function openCreate() {
  Object.assign(form, { name: '', contact: '', phone: '' });
  dialogError.value = null;
  showCreate.value = true;
}

function openLink(distributorId?: string) {
  selectedDistributor.value = distributorId ?? directory.value[0]?.id ?? '';
  dialogError.value = null;
  showLink.value = true;
}

async function save(action: () => Promise<Supplier>, close: () => void, title: string) {
  dialogError.value = null;
  saving.value = true;
  try {
    const supplier = await action();
    close();
    freshId.value = supplier.id;
    toast(title, supplier.name);
    await load();
  } catch (e) {
    dialogError.value = e instanceof ApiError ? e.message : 'No se pudo guardar el proveedor.';
  } finally {
    saving.value = false;
  }
}

const create = () =>
  save(
    () => createStoreSupplier(storeId(), { name: form.name.trim(), contact: form.contact.trim(), phone: form.phone.trim() }),
    () => (showCreate.value = false),
    'Proveedor registrado',
  );

const link = () =>
  save(
    () => linkPlatformSupplier(storeId(), selectedDistributor.value),
    () => (showLink.value = false),
    'Distribuidora agregada',
  );

onMounted(load);
</script>

<template>
  <section class="page">
    <div class="hero">
      <div class="hero-copy">
        <h1 class="display">Proveedores</h1>
        <p class="sub">
          A quién le compra. Los que usan Repone reciben sus pedidos en su panel; a los demás se los envía por WhatsApp.
        </p>
        <div class="hero-actions">
          <button class="btn" @click="openCreate"><Icon name="plus" :size="18" /> Nuevo proveedor</button>
          <button v-if="directory.length" class="btn btn-ghost" @click="openLink()">
            <Icon name="link" :size="18" /> Agregar distribuidora de Repone
          </button>
        </div>
      </div>

      <div class="hero-figure" aria-live="polite">
        <span class="label">Proveedores del local</span>
        <span v-if="loading" class="skeleton" style="width: 110px; height: 72px"></span>
        <template v-else-if="!error">
          <strong class="value figure">{{ suppliers.length }}</strong>
          <span v-if="suppliers.length" class="note">
            {{ onRepone }} en Repone · {{ byWhatsApp }} por WhatsApp
          </span>
          <span v-else class="note">Registre el primero para armar pedidos.</span>
        </template>
      </div>
    </div>

    <Transition name="reveal">
      <div v-if="error" class="error-box" role="alert">
        {{ error.message }}
        <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
      </div>
    </Transition>

    <section class="area" :aria-busy="loading">
      <header class="area-head">
        <h2 class="section-title">Sus proveedores</h2>
        <span class="muted small">Cómo recibe cada uno sus pedidos</span>
      </header>
      <div v-if="loading" class="rows">
        <span v-for="n in 3" :key="n" class="skeleton" style="height: 18px"></span>
      </div>
      <p v-else-if="!suppliers.length && !error" class="empty-note">
        Todavía no registró proveedores. Agregue a quien le trae la mercadería para que Repone arme un pedido por cada uno.
      </p>
      <ul v-else class="items">
        <li v-for="supplier in suppliers" :key="supplier.id" :class="{ fresh: supplier.id === freshId }">
          <span class="mark" :class="supplier.registered ? 'on-repone' : 'by-whatsapp'" aria-hidden="true">
            <Icon :name="supplier.registered ? 'store' : 'chat'" :size="18" />
          </span>
          <div class="what">
            <strong>{{ supplier.name }}</strong>
            <small>
              {{ supplier.contact || 'Sin contacto registrado' }}
              <template v-if="supplier.phone"> · <span class="phone">{{ supplier.phone }}</span></template>
            </small>
          </div>
          <div class="channel">
            <span v-if="supplier.registered" class="badge brand">En Repone</span>
            <span v-else class="badge whatsapp">Por WhatsApp</span>
            <span v-if="supplier.registered && supplier.authorized" class="tag brand">Ve su rotación</span>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="directory.length" class="area">
      <header class="area-head">
        <h2 class="section-title">Distribuidoras en Repone</h2>
        <span class="muted small">Puede agregarlas y autorizarlas</span>
      </header>
      <ul class="items">
        <li v-for="item in directory" :key="item.id">
          <span class="mark on-repone" aria-hidden="true"><Icon name="store" :size="18" /></span>
          <div class="what">
            <strong>{{ item.name }}</strong>
            <small>{{ item.contact || 'Distribuidora en Repone' }}</small>
          </div>
          <button class="btn btn-ghost btn-sm" @click="openLink(item.id)"><Icon name="link" :size="16" /> Agregar</button>
        </li>
      </ul>
    </section>

    <Transition name="modal">
      <AppDialog v-if="showCreate" title="Nuevo proveedor" :busy="saving" @close="showCreate = false">
        <form class="form-grid" @submit.prevent="create">
          <label class="field wide">Nombre<input v-model="form.name" required maxlength="150" placeholder="Mayorista Don Pepe" /></label>
          <label class="field">Contacto<input v-model="form.contact" maxlength="150" placeholder="José Pérez" /></label>
          <label class="field">
            Celular (WhatsApp)
            <input v-model="form.phone" inputmode="tel" maxlength="20" placeholder="51912345678" />
            <small>Con código de país, para enviarle pedidos por WhatsApp.</small>
          </label>
          <Transition name="reveal">
            <div v-if="dialogError" class="error-box wide" role="alert">{{ dialogError }}</div>
          </Transition>
          <div class="dialog-buttons wide">
            <button type="button" class="btn btn-ghost" :disabled="saving" @click="showCreate = false">Cancelar</button>
            <button class="btn" type="submit" :disabled="saving">
              <span v-if="saving" class="spinner" aria-hidden="true"></span>
              {{ saving ? 'Guardando…' : 'Registrar proveedor' }}
              <span v-if="!saving" class="chip-dot"><Icon name="check" :size="16" /></span>
            </button>
          </div>
        </form>
      </AppDialog>
    </Transition>

    <Transition name="modal">
      <AppDialog v-if="showLink" title="Agregar distribuidora de Repone" :busy="saving" @close="showLink = false">
        <p class="intro">
          Al agregarla, la distribuidora recibirá sus pedidos en Repone y podrá ver la rotación de los productos que le
          compra. No verá el resto de su inventario.
        </p>
        <form class="link-form" @submit.prevent="link">
          <fieldset class="options">
            <legend class="visually-hidden">Distribuidora</legend>
            <label
              v-for="item in directory"
              :key="item.id"
              class="option"
              :class="{ picked: selectedDistributor === item.id }"
            >
              <input v-model="selectedDistributor" class="visually-hidden" type="radio" name="distributor" :value="item.id" required />
              <span class="dot" aria-hidden="true"><Icon v-if="selectedDistributor === item.id" name="check" :size="14" /></span>
              <span class="who">
                <strong>{{ item.name }}</strong>
                <small>{{ item.contact || 'Distribuidora en Repone' }}</small>
              </span>
            </label>
          </fieldset>
          <Transition name="reveal">
            <div v-if="dialogError" class="error-box" role="alert">{{ dialogError }}</div>
          </Transition>
          <div class="dialog-buttons">
            <button type="button" class="btn btn-ghost" :disabled="saving" @click="showLink = false">Cancelar</button>
            <button class="btn" type="submit" :disabled="saving || !selectedDistributor">
              <span v-if="saving" class="spinner" aria-hidden="true"></span>
              {{ saving ? 'Guardando…' : 'Agregar y autorizar' }}
              <span v-if="!saving" class="chip-dot"><Icon name="check" :size="16" /></span>
            </button>
          </div>
        </form>
      </AppDialog>
    </Transition>
  </section>
</template>

<style scoped>
.area { display: grid; gap: 6px; align-content: start; }
.area-head {
  display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap;
  padding-bottom: 10px; border-bottom: 1.5px solid var(--ink);
}
.small { font-size: 13px; }
.rows { display: grid; gap: 16px; padding: 14px 0; }
.items { list-style: none; margin: 0; padding: 0; display: grid; }
.items li {
  display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--line);
}
.items li:last-child { border-bottom: 0; }
.mark {
  display: grid; place-items: center; width: 42px; height: 42px; flex: none;
  border-radius: 48% 52% 46% 54% / 56% 46% 54% 44%;
}
.mark.on-repone { background: var(--pond); }
.mark.by-whatsapp { background: var(--sun); }
.what { display: grid; gap: 2px; min-width: 0; flex: 1; }
.what strong { font-weight: 700; font-size: 16px; letter-spacing: -0.01em; }
.what small { color: var(--ink-soft); font-size: 14px; }
.phone { font-variant-numeric: tabular-nums; }
.channel { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
.badge.whatsapp { background: var(--sun); }
li.fresh { animation: fresh 2s ease; }
@keyframes fresh { 0%, 35% { background: var(--land-soft); } }

.intro { margin: 0; font-size: 15px; line-height: 1.5; }
.link-form { display: grid; gap: 14px; }
.options { border: 0; margin: 0; padding: 0; display: grid; gap: 8px; }
.option {
  display: flex; align-items: center; gap: 12px; padding: 10px 14px 10px 10px; cursor: pointer;
  border: 1.5px solid var(--line-strong); border-radius: 999px; background: var(--paper);
  transition: background-color var(--duration-fast) ease, border-color var(--duration-fast) ease,
    transform var(--duration-press) var(--ease-out);
}
.option:active { transform: scale(0.99); }
.option.picked { border-color: var(--ink); background: var(--pond-soft); }
.option:focus-within { box-shadow: var(--focus); }
.dot {
  display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; flex: none;
  border: 1.5px solid var(--ink); background: var(--paper);
}
.option.picked .dot { background: var(--ink); color: var(--water); }
.who { display: grid; gap: 1px; min-width: 0; }
.who strong { font-size: 15px; }
.who small { font-size: 13px; color: var(--ink-soft); }
@media (hover: hover) and (pointer: fine) {
  .option:not(.picked):hover { border-color: var(--ink); }
}
@media (max-width: 900px) {
  /* On a phone the title sits on the land: secondary text takes the ink, never grey on green. */
  .hero-copy .sub { color: var(--ink); }
}
@media (max-width: 600px) {
  .items li { flex-wrap: wrap; }
  .channel { width: 100%; justify-content: flex-start; padding-left: 56px; }
}
@media (prefers-reduced-motion: reduce) {
  .option:active { transform: none; }
  li.fresh { animation-duration: 0.8s; }
}
</style>
