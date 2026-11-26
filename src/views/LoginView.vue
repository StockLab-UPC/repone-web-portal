<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ApiError } from '../api/http';
import { signIn } from '../api/repone';
import { session } from '../session/session';
import CoastBackdrop from '../ui/CoastBackdrop.vue';
import Icon from '../ui/Icon.vue';

const router = useRouter();
const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref<ApiError | null>(null);

async function submit() {
  loading.value = true;
  error.value = null;
  try {
    const result = await signIn(email.value, password.value);
    session.token = result.token;
    session.expiresAt = result.expiresAt;
    session.user = result.user;
    session.stores = result.stores ?? [];
    session.suppliers = result.suppliers ?? [];
    session.store = null;
    session.supplier = null;
    await router.push('/workspaces');
  } catch (e) {
    error.value = e instanceof ApiError ? e : null;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="login">
    <CoastBackdrop />
    <section class="brand">
      <div class="mark">
        <svg viewBox="0 0 40 32" width="44" height="35" aria-hidden="true">
          <path d="M6 18C3 10 9 3 18 4c7 .8 9 4 15 3 5-.8 6 6 2 10-5 5-3 12-11 12-6 0-6-4-11-5S8 23 6 18Z" />
        </svg>
        Repone
      </div>
      <h1 class="display">Sepa cuánto comprar, no solo cuánto le queda.</h1>
      <p class="sub">
        Para bodegas y minimarkets: catálogo, reposición explicada y pedidos a sus proveedores. Para distribuidoras: la rotación
        de sus productos por zona y los pedidos de las bodegas.
      </p>
    </section>

    <form class="sheet" @submit.prevent="submit">
      <h2>Ingresar a Repone</h2>
      <label class="field">
        Correo
        <input v-model="email" type="email" autocomplete="username" required placeholder="usted@correo.pe" />
      </label>
      <label class="field">
        Contraseña
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <Transition name="reveal">
        <div v-if="error" class="error-box" role="alert">
          {{ error.message }}
          <small v-if="error.correlationId">Código de seguimiento: {{ error.correlationId }}</small>
        </div>
      </Transition>
      <button class="btn submit" type="submit" :disabled="loading">
        <span v-if="loading" class="spinner" aria-hidden="true"></span>
        {{ loading ? 'Ingresando…' : 'Ingresar' }}
        <span v-if="!loading" class="chip-dot"><Icon name="arrow" :size="16" /></span>
      </button>
    </form>
  </main>
</template>

<style scoped>
.login {
  position: relative; isolation: isolate; min-height: 100vh; display: grid; grid-template-columns: 1.15fr 0.85fr;
  align-items: center; gap: 56px; padding: 48px clamp(18px, 6vw, 104px);
}
.brand { display: grid; gap: 26px; align-content: center; }
.mark { display: inline-flex; align-items: center; gap: 12px; font-weight: 800; font-size: 28px; letter-spacing: -0.04em; }
.mark path { fill: var(--land); stroke: var(--ink); stroke-width: 1.5; }
.brand .display { font-size: 76px; max-width: 11ch; }
.brand .sub { font-size: 18px; max-width: 46ch; color: var(--ink); }
.sheet {
  display: grid; gap: 18px; padding: 34px; width: 100%; max-width: 440px; justify-self: center;
  background: var(--paper); border: 1.5px solid var(--ink); border-radius: 36px;
  box-shadow: 0 30px 70px rgb(44 46 42 / 20%);
}
.sheet h2 { margin: 0 0 2px; font-size: 30px; font-weight: 800; letter-spacing: -0.035em; line-height: 1; }
.submit { min-height: 52px; margin-top: 4px; }
/* First screen of the session: one quiet entrance with a short stagger. */
.brand > *, .sheet { animation: rise 420ms var(--ease-out) both; }
.brand .display { animation-delay: 50ms; }
.brand .sub { animation-delay: 100ms; }
.sheet { animation-delay: 140ms; }
@keyframes rise { from { opacity: 0; transform: translateY(10px); } }
@media (max-width: 900px) {
  .login { grid-template-columns: 1fr; gap: 32px; padding-top: 32px; align-content: start; }
  .brand .display { font-size: 46px; }
  .brand .sub { font-size: 16px; }
  .sheet { padding: 24px; border-radius: 30px; }
}
@media (prefers-reduced-motion: reduce) {
  .brand > *, .sheet { animation-name: fade; }
  @keyframes fade { from { opacity: 0; } }
}
</style>
