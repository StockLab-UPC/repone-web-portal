import { request } from './http';
import type {
  DirectorySupplier,
  ExpiringLot,
  ImportResult,
  Lot,
  NewProduct,
  NewSale,
  Sale,
  NewSupplier,
  Order,
  OrderSending,
  OrderStatus,
  OrderSummary,
  PortfolioStore,
  Product,
  ProductPage,
  PurchaseRequest,
  PurchaseRequestStatus,
  QuantityLine,
  Recommendation,
  ReplenishmentSettings,
  Rotation,
  SalesSummary,
  Session,
  StoreAccess,
  StoreAlert,
  Supplier,
  SupplierAccess,
  SupplierProfile,
} from './types';

const store = (storeId: string) => `/api/v1/stores/${storeId}`;
const supplier = (supplierId: string) => `/api/v1/suppliers/${supplierId}`;

// Identity

export const signIn = (email: string, password: string) =>
  request<Session>('POST', '/api/v1/auth/sessions', { email, password });

export const listMyStores = () => request<StoreAccess[]>('GET', '/api/v1/me/stores');

export const listMySuppliers = () => request<SupplierAccess[]>('GET', '/api/v1/me/suppliers');

// Inventory & Sales

export function listProducts(storeId: string, query: string, page: number, size: number) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (query.trim()) params.set('query', query.trim());
  return request<ProductPage>('GET', `${store(storeId)}/products?${params}`);
}

export const registerProduct = (storeId: string, product: NewProduct) =>
  request<Product>('POST', `${store(storeId)}/products`, product);

export function importProducts(storeId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  return request<ImportResult>('POST', `${store(storeId)}/products/imports`, form);
}

export const assignProductSupplier = (storeId: string, productId: string, supplierId: string) =>
  request<Product>('PUT', `${store(storeId)}/products/${productId}/supplier`, { supplierId });

export const registerLot = (storeId: string, productId: string, lot: { expiresOn: string; quantity: number }) =>
  request<Lot>('POST', `${store(storeId)}/products/${productId}/lots`, lot);

export const listExpiringLots = (storeId: string, days = 30) =>
  request<ExpiringLot[]>('GET', `${store(storeId)}/lots?expiringWithinDays=${days}`);

export const registerSale = (storeId: string, sale: NewSale) =>
  request<Sale>('POST', `${store(storeId)}/sales`, sale);

export const getSalesSummary = (storeId: string, date: string) =>
  request<SalesSummary>('GET', `${store(storeId)}/sales/summary?date=${date}`);

// Replenishment & Purchase Orders

export const listRecommendations = (storeId: string, all = false) =>
  request<Recommendation[]>('GET', `${store(storeId)}/recommendations?all=${all}`);

export const adjustRecommendation = (storeId: string, productId: string, approvedQuantity: number) =>
  request<Recommendation>('PUT', `${store(storeId)}/recommendations/${productId}/adjustment`, { approvedQuantity });

export const resetRecommendation = (storeId: string, productId: string) =>
  request<void>('DELETE', `${store(storeId)}/recommendations/${productId}/adjustment`);

export const getReplenishmentSettings = (storeId: string) =>
  request<ReplenishmentSettings>('GET', `${store(storeId)}/replenishment-settings`);

export const updateReplenishmentSettings = (storeId: string, settings: ReplenishmentSettings) =>
  request<ReplenishmentSettings>('PUT', `${store(storeId)}/replenishment-settings`, settings);

export const listAlerts = (storeId: string, status: 'unread' | 'all' = 'unread') =>
  request<StoreAlert[]>('GET', `${store(storeId)}/alerts?status=${status}`);

export const markAlertRead = (storeId: string, alertId: string) =>
  request<void>('POST', `${store(storeId)}/alerts/${alertId}/read`);

export const generateOrders = (storeId: string, lines: QuantityLine[]) =>
  request<Order[]>('POST', `${store(storeId)}/orders`, { lines });

export function listOrders(storeId: string, status?: OrderStatus) {
  const query = status ? `?status=${status}` : '';
  return request<OrderSummary[]>('GET', `${store(storeId)}/orders${query}`);
}

export const getOrder = (storeId: string, orderId: string) =>
  request<Order>('GET', `${store(storeId)}/orders/${orderId}`);

export const sendOrder = (storeId: string, orderId: string) =>
  request<OrderSending>('POST', `${store(storeId)}/orders/${orderId}/sending`);

export const receiveOrder = (storeId: string, orderId: string, receiptId: string, lines: QuantityLine[]) =>
  request<Order>('POST', `${store(storeId)}/orders/${orderId}/receipts`, { receiptId, lines });

export const cancelOrder = (storeId: string, orderId: string) =>
  request<Order>('POST', `${store(storeId)}/orders/${orderId}/cancellation`);

// Supplier & Distribution

export const listStoreSuppliers = (storeId: string) => request<Supplier[]>('GET', `${store(storeId)}/suppliers`);

export const createStoreSupplier = (storeId: string, newSupplier: NewSupplier) =>
  request<Supplier>('POST', `${store(storeId)}/suppliers`, newSupplier);

export const linkPlatformSupplier = (storeId: string, platformSupplierId: string) =>
  request<Supplier>('POST', `${store(storeId)}/suppliers`, { platformSupplierId });

export const listSupplierDirectory = (storeId: string) =>
  request<DirectorySupplier[]>('GET', `${store(storeId)}/supplier-directory`);

export const getSupplierProfile = (supplierId: string) => request<SupplierProfile>('GET', supplier(supplierId));

export const listPortfolioStores = (supplierId: string) =>
  request<PortfolioStore[]>('GET', `${supplier(supplierId)}/stores`);

export const listPurchaseRequests = (supplierId: string, status: PurchaseRequestStatus) =>
  request<PurchaseRequest[]>('GET', `${supplier(supplierId)}/purchase-requests?status=${status}`);

export const acceptPurchaseRequest = (supplierId: string, orderId: string) =>
  request<PurchaseRequest>('POST', `${supplier(supplierId)}/purchase-requests/${orderId}/acceptance`);

// Analytics

export const getRotation = (supplierId: string, weeks = 4) =>
  request<Rotation>('GET', `${supplier(supplierId)}/rotation?weeks=${weeks}`);
