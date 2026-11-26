import { createRouter, createWebHistory } from 'vue-router';
import { session } from './session/session';
import AppShell from './components/AppShell.vue';
import LoginView from './views/LoginView.vue';
import WorkspaceSelectView from './views/WorkspaceSelectView.vue';
import SalesView from './views/store/SalesView.vue';
import HomeView from './views/store/HomeView.vue';
import InventoryView from './views/InventoryView.vue';
import ReplenishmentView from './views/store/ReplenishmentView.vue';
import OrdersView from './views/store/OrdersView.vue';
import OrderDetailView from './views/store/OrderDetailView.vue';
import SuppliersView from './views/store/SuppliersView.vue';
import RotationView from './views/distributor/RotationView.vue';
import PurchaseRequestsView from './views/distributor/PurchaseRequestsView.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginView, meta: { public: true } },
    { path: '/workspaces', component: WorkspaceSelectView },
    { path: '/stores', redirect: '/workspaces' },
    {
      // Workspace of a store owner (US01 to US16).
      path: '/',
      component: AppShell,
      meta: { needsStore: true },
      children: [
        { path: '', redirect: '/home' },
        { path: 'home', component: HomeView },
        { path: 'sales', component: SalesView },
        { path: 'inventory', component: InventoryView },
        { path: 'replenishment', component: ReplenishmentView },
        { path: 'orders', component: OrdersView },
        { path: 'orders/:orderId', component: OrderDetailView, props: true },
        { path: 'suppliers', component: SuppliersView },
      ],
    },
    {
      // Workspace of a distributor executive (US17 and US18).
      path: '/distributor',
      component: AppShell,
      meta: { needsSupplier: true },
      children: [
        { path: '', redirect: '/distributor/rotation' },
        { path: 'rotation', component: RotationView },
        { path: 'requests', component: PurchaseRequestsView },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach((to) => {
  if (!to.meta.public && !session.token) return '/login';
  if (to.meta.needsStore && !session.store) return session.supplier ? '/distributor' : '/workspaces';
  if (to.meta.needsSupplier && !session.supplier) return session.store ? '/' : '/workspaces';
  return true;
});
