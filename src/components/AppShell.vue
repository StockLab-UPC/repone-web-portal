<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { leaveWorkspace, session, signOut } from '../session/session';
import { initials } from '../utils/format';
import AppToast from './AppToast.vue';
import Icon, { type IconName } from '../ui/Icon.vue';
import { areaOf, coastFor, fitCoast, type Anchor } from '../ui/coast';

const router = useRouter();
const route = useRoute();

interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: IconName;
}

const storeNav: NavItem[] = [
  { to: '/home', label: 'Inicio', short: 'Inicio', icon: 'home' },
  { to: '/sales', label: 'Nueva venta', short: 'Ventas', icon: 'tag' },
  { to: '/inventory', label: 'Inventario', short: 'Inventario', icon: 'box' },
  { to: '/replenishment', label: 'Reposición', short: 'Reponer', icon: 'cart' },
  { to: '/orders', label: 'Pedidos', short: 'Pedidos', icon: 'truck' },
  { to: '/suppliers', label: 'Proveedores', short: 'Proveed.', icon: 'users' },
];

const distributorNav: NavItem[] = [
  { to: '/distributor/rotation', label: 'Rotación por zona', short: 'Rotación', icon: 'map' },
  { to: '/distributor/requests', label: 'Pedidos de bodegas', short: 'Pedidos', icon: 'inbox' },
];

const isDistributor = computed(() => route.path.startsWith('/distributor'));
const nav = computed(() => (isDistributor.value ? distributorNav : storeNav));
const userInitials = computed(() => initials(session.user?.fullName ?? ''));
const title = computed(() => (isDistributor.value ? session.supplier?.name : session.store?.name));
const subtitle = computed(() => (isDistributor.value ? 'Distribuidora' : session.store?.zone));
const hasOtherWorkspaces = computed(() => session.stores.length + session.suppliers.length > 1);
const switchLabel = computed(() => (session.suppliers.length > 0 ? 'Cambiar de espacio' : 'Cambiar de local'));

// One coast for the whole shell: navigating redraws it into the next screen's lobe. On wide
// screens the lobe is fitted around the screen's key figure, so it follows the centred content.
const shellRef = ref<HTMLElement | null>(null);
const frame = reactive<{
  width: number;
  narrow: boolean;
  anchor: Anchor | null;
  bottom: number;
  left: number;
  gutter: number;
}>({
  width: window.innerWidth,
  narrow: window.innerWidth <= 900,
  anchor: null,
  bottom: 560,
  left: 0,
  gutter: 0,
});

function measure() {
  const shell = shellRef.value;
  frame.width = document.documentElement.clientWidth;
  frame.narrow = window.innerWidth <= 900;
  if (!shell || frame.narrow) return;
  const box = shell.getBoundingClientRect();
  const figure = shell.querySelector('.main .atlas-label, .main .hero-figure');
  const hero = shell.querySelector('.main .hero');
  const copy = shell.querySelector('.main .hero-copy');
  const page = shell.querySelector('.main .page');
  if (!figure) {
    frame.anchor = null;
    return;
  }
  const f = figure.getBoundingClientRect();
  frame.anchor = { x: f.left - box.left, y: f.top - box.top, w: f.width, h: f.height };
  frame.bottom = (hero ?? figure).getBoundingClientRect().bottom - box.top + 10;
  frame.left = copy ? copy.getBoundingClientRect().right - box.left + 24 : 0;
  frame.gutter = page ? frame.width - (page.getBoundingClientRect().right - box.left) : 0;
}

const coast = computed(() => {
  const area = areaOf(route.path);
  if (frame.narrow || !frame.anchor) return { ...coastFor(area), fitted: false, showAccent: true };
  const fitted = fitCoast(area, frame.anchor, frame.width, frame.bottom, frame.left);
  // The corner accent only shows where the window leaves room beside the content.
  return { ...fitted, fitted: true, showAccent: frame.gutter > 150 };
});
const coastHeight = computed(() => Math.max(frame.bottom + 260, 640));

let resizeObserver: ResizeObserver | null = null;
function remeasureSoon() {
  nextTick(() => {
    measure();
    window.setTimeout(measure, 120);
  });
}
watch(() => route.path, remeasureSoon);

const isActive = (item: NavItem) => route.path === item.to || route.path.startsWith(`${item.to}/`);

const menuOpen = ref(false);
const menuRoot = ref<HTMLElement | null>(null);

function onDocumentClick(event: MouseEvent) {
  if (menuOpen.value && menuRoot.value && !menuRoot.value.contains(event.target as Node)) menuOpen.value = false;
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') menuOpen.value = false;
}
onMounted(() => {
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', measure);
  // Content arrives after the API answers: re-fit the coast when the page changes size.
  resizeObserver = new ResizeObserver(() => measure());
  const main = shellRef.value?.querySelector('.main');
  if (main) resizeObserver.observe(main);
  remeasureSoon();
});
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
  document.removeEventListener('keydown', onKeydown);
  window.removeEventListener('resize', measure);
  resizeObserver?.disconnect();
});

async function changeWorkspace() {
  menuOpen.value = false;
  leaveWorkspace();
  await router.push('/workspaces');
}

async function leave() {
  menuOpen.value = false;
  signOut();
  await router.push('/login');
}
</script>

<template>
  <div ref="shellRef" class="shell" :class="isDistributor ? 'is-distributor' : 'is-store'">
    <svg
      v-if="coast.fitted"
      class="coast fitted"
      :viewBox="`0 0 ${frame.width} ${coastHeight}`"
      :style="{ height: `${coastHeight}px` }"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path class="lobe" :class="`tone-${coast.tone}`" :style="{ d: `path('${coast.main}')` }" />
      <path
        v-if="coast.showAccent"
        class="lobe accent"
        :class="`tone-${coast.accentTone}`"
        :style="{ d: `path('${coast.accent}')` }"
      />
    </svg>
    <svg v-else class="coast corner" viewBox="0 0 1000 640" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
      <path class="lobe" :class="`tone-${coast.tone}`" :style="{ d: `path('${coast.main}')` }" />
      <path class="lobe accent" :class="`tone-${coast.accentTone}`" :style="{ d: `path('${coast.accent}')` }" />
    </svg>

    <header class="topbar">
      <RouterLink :to="nav[0].to" class="mark" aria-label="Repone, ir al inicio">
        <svg viewBox="0 0 40 32" width="40" height="32" aria-hidden="true">
          <path d="M6 18C3 10 9 3 18 4c7 .8 9 4 15 3 5-.8 6 6 2 10-5 5-3 12-11 12-6 0-6-4-11-5S8 23 6 18Z" />
        </svg>
        <span>Repone</span>
      </RouterLink>

      <nav class="nav" aria-label="Secciones">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="nav-pill"
          :class="{ active: isActive(item) }"
          :aria-current="isActive(item) ? 'page' : undefined"
        >
          <span class="nav-chip"><Icon :name="item.icon" :size="16" /></span>
          <span class="nav-label">{{ item.label }}</span>
          <span class="nav-short">{{ item.short }}</span>
        </RouterLink>
      </nav>

      <div ref="menuRoot" class="account">
        <button class="place" :aria-expanded="menuOpen" aria-haspopup="menu" @click="menuOpen = !menuOpen">
          <span class="place-text">
            <strong>{{ title }}</strong>
            <small>{{ subtitle }}</small>
          </span>
          <span class="avatar" aria-hidden="true">{{ userInitials }}</span>
        </button>
        <Transition name="menu">
          <div v-if="menuOpen" class="menu" role="menu">
            <p class="menu-who">{{ session.user?.fullName }}</p>
            <button v-if="hasOtherWorkspaces || !isDistributor" role="menuitem" @click="changeWorkspace">
              <Icon name="swap" :size="18" /> {{ switchLabel }}
            </button>
            <button role="menuitem" @click="leave"><Icon name="logout" :size="18" /> Cerrar sesión</button>
          </div>
        </Transition>
      </div>
    </header>

    <main class="main">
      <RouterView v-slot="{ Component, route: current }">
        <Transition name="page" mode="out-in" @after-enter="measure">
          <component :is="Component" :key="current.path" />
        </Transition>
      </RouterView>
    </main>
    <AppToast />
  </div>
</template>

<style scoped>
.shell { position: relative; min-height: 100vh; overflow-x: clip; isolation: isolate; --hero-land: var(--land); }
.shell.is-distributor { --hero-land: var(--pond); }

/* The coast: one lobe of land per screen, leaving the frame on the top and right edges. */
.coast { position: absolute; z-index: -1; pointer-events: none; overflow: visible; }
.coast.fitted { top: 0; left: 0; width: 100%; }
.coast.corner { top: 0; right: 0; width: min(64vw, 1100px); height: min(41vw, 704px); }
.lobe { transition: d var(--duration-coast) var(--ease-coast), fill 300ms ease; }
.tone-land { fill: var(--land); }
.tone-pond { fill: var(--pond); }
.tone-sun { fill: var(--sun); }
.tone-coral { fill: var(--coral); }
.tone-lilac { fill: var(--lilac); }

.topbar {
  position: relative; z-index: 5; display: grid; grid-template-columns: auto 1fr auto; align-items: center;
  gap: 24px; padding: 18px 40px; max-width: 1360px; margin: 0 auto;
}
.mark { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font-weight: 800; font-size: 24px; letter-spacing: -0.04em; }
.mark svg path { fill: var(--land); stroke: var(--ink); stroke-width: 1.5; }
.is-distributor .mark svg path { fill: var(--pond); }

/* One segmented capsule: the sections sit inside it, the live one fills with land. */
.nav {
  display: flex; gap: 2px; justify-self: center; padding: 4px; border-radius: 999px;
  background: var(--paper); border: 1.5px solid var(--ink); box-shadow: 0 8px 24px rgb(44 46 42 / 8%);
}
.nav-pill {
  display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 16px 0 5px;
  border-radius: 999px; border: 0; text-decoration: none; font-weight: 700; font-size: 15px;
  background: transparent; color: var(--ink-soft);
  transition: background-color var(--duration-fast) ease, border-color var(--duration-fast) ease,
    transform var(--duration-press) var(--ease-out);
}
.nav-pill:active { transform: scale(0.97); }
.nav-chip {
  display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; color: var(--ink);
  transition: background-color var(--duration-fast) ease, color var(--duration-fast) ease;
}
/* Live: the capsule fills and the ink chip sits on its leading edge. */
.nav-pill.active { background: var(--land); color: var(--ink); }
.is-distributor .nav-pill.active { background: var(--pond); }
.nav-pill.active .nav-chip { background: var(--ink); color: var(--water); }
.nav-short { display: none; }
@media (hover: hover) and (pointer: fine) {
  .nav-pill:not(.active):hover { background: var(--water); color: var(--ink); }
}

.account { position: relative; justify-self: end; }
.place {
  display: inline-flex; align-items: center; gap: 12px; min-height: 48px; padding: 4px 4px 4px 18px;
  border-radius: 999px; border: 1.5px solid var(--ink); background: var(--paper); text-align: left;
  transition: transform var(--duration-press) var(--ease-out);
}
.place:active { transform: scale(0.98); }
.place-text { display: grid; line-height: 1.15; }
.place-text strong { font-size: 15px; font-weight: 800; letter-spacing: -0.01em; }
.place-text small { font-size: 12.5px; color: var(--ink-soft); font-weight: 600; }
.avatar {
  display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%;
  background: var(--sun); font-size: 13px; font-weight: 800;
}
.menu {
  position: absolute; right: 0; top: calc(100% + 8px); min-width: 240px; padding: 8px; display: grid; gap: 2px;
  background: var(--paper); border: 1.5px solid var(--ink); border-radius: 24px; z-index: 20;
  box-shadow: 0 18px 40px rgb(44 46 42 / 18%); transform-origin: top right;
}
.menu-who { margin: 6px 12px 8px; font-size: 13px; color: var(--ink-soft); font-weight: 600; }
.menu button {
  display: flex; align-items: center; gap: 10px; border: 0; background: transparent; text-align: left;
  padding: 11px 12px; border-radius: 999px; font-weight: 700; font-size: 15px;
}
.menu button:hover, .menu button:focus-visible { background: var(--water-deep); }
.menu-enter-active { transition: opacity var(--duration-fast) var(--ease-out), transform var(--duration-fast) var(--ease-out); }
.menu-leave-active { transition: opacity 120ms ease; }
.menu-enter-from { opacity: 0; transform: scale(0.96) translateY(-4px); }
.menu-leave-to { opacity: 0; }

.main { position: relative; z-index: 1; min-width: 0; }

@media (max-width: 1100px) {
  .nav-pill { padding-right: 12px; }
  .topbar { gap: 14px; padding-inline: 24px; }
}
@media (max-width: 900px) {
  .coast.corner { width: 62vw; height: 40vw; right: -18vw; top: -16vw; }
  .topbar { grid-template-columns: auto 1fr; padding: 14px 18px; }
  .mark { font-size: 21px; }
  .place-text { display: none; }
  .place { padding: 4px; }
  /* On a phone the capsules move to a bar at the thumb. */
  .nav {
    position: fixed; z-index: 30; left: 12px; right: 12px; bottom: 12px; justify-self: stretch;
    justify-content: space-between; flex-wrap: nowrap;
    gap: 4px; padding: 6px; box-shadow: 0 12px 30px rgb(44 46 42 / 18%);
  }
  .nav-pill { flex: 1; flex-direction: column; gap: 2px; min-height: 54px; padding: 4px 2px; font-size: 11px; background: transparent; border-radius: 26px; }
  .nav-label { display: none; }
  .nav-short { display: block; }
  .nav-chip { width: 28px; height: 28px; }
}

@media (prefers-reduced-motion: reduce) {
  .lobe { transition: fill 200ms ease; }
  .nav-pill:active, .place:active { transform: none; }
}
</style>

<style>
/* Section changes happen tens of times a day: a short fade with a 4px lift, no exit animation. */
.page-enter-active { transition: opacity var(--duration-base) var(--ease-out), transform var(--duration-base) var(--ease-out); }
.page-enter-from { opacity: 0; transform: translateY(4px); }
@media (prefers-reduced-motion: reduce) { .page-enter-from { transform: none; } }
</style>
