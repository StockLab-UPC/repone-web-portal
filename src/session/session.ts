import { reactive, watch } from 'vue';
import type { StoreAccess, SupplierAccess, UserSummary } from '../api/types';

interface SessionState {
  token: string | null;
  expiresAt: string | null;
  user: UserSummary | null;
  /** Workspaces the user can open: stores it belongs to and distributors it works for. */
  stores: StoreAccess[];
  suppliers: SupplierAccess[];
  /** Workspace in use: a store or a distributor, never both. */
  store: StoreAccess | null;
  supplier: SupplierAccess | null;
}

const STORAGE_KEY = 'repone.portal.session';

function empty(): SessionState {
  return { token: null, expiresAt: null, user: null, stores: [], suppliers: [], store: null, supplier: null };
}

function load(): SessionState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<SessionState>;
      if (parsed.expiresAt && new Date(parsed.expiresAt) > new Date()) return { ...empty(), ...parsed };
    }
  } catch {
    // Storage can be blocked; the portal still works for the current tab.
  }
  return empty();
}

export const session = reactive<SessionState>(load());

watch(session, (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Ignore: the session simply will not survive a reload.
  }
});

export function chooseStore(store: StoreAccess): void {
  session.supplier = null;
  session.store = store;
}

export function chooseSupplier(supplier: SupplierAccess): void {
  session.store = null;
  session.supplier = supplier;
}

export function leaveWorkspace(): void {
  session.store = null;
  session.supplier = null;
}

export function signOut(): void {
  Object.assign(session, empty());
}
