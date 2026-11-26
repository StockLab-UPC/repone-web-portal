export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
}

export interface StoreAccess {
  id: string;
  name: string;
  zone: string;
  role: string;
}

export interface SupplierAccess {
  id: string;
  name: string;
  role: string;
}

export interface Session {
  token: string;
  tokenType: string;
  expiresAt: string;
  user: UserSummary;
  stores?: StoreAccess[];
  suppliers?: SupplierAccess[];
}

// Inventory & Sales

export interface Product {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  price: number;
  quantity: number;
  reorderPoint: number;
  lowStock: boolean;
  supplierId?: string | null;
}

export interface ProductPage {
  content: Product[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface NewProduct {
  sku: string;
  barcode: string;
  name: string;
  price: number;
  initialStock: number;
  reorderPoint: number;
}

export interface ImportRowError {
  row: number;
  message: string;
}

export interface ImportResult {
  processed: number;
  created: number;
  failed: number;
  errors: ImportRowError[];
}

export interface Lot {
  lotId: string;
  productId: string;
  productName?: string;
  expiresOn: string;
  remainingQuantity: number;
  daysToExpire?: number;
}

export interface ExpiringLot {
  lotId: string;
  productId: string;
  productName: string;
  expiresOn: string;
  remainingQuantity: number;
  daysToExpire: number;
}

export interface NewSale {
  clientSaleId: string;
  soldAt: string;
  lines: { productId: string; quantity: number; unitPrice: number }[];
}
export interface Sale {
  saleId: string;
  clientSaleId: string;
  total: number;
  status: string;
}

export interface SalesSummary {
  date: string;
  salesCount: number;
  unitsSold: number;
  total: number;
}

// Replenishment & Purchase Orders

export type RecommendationStatus = 'READY' | 'LEARNING';

export interface Recommendation {
  productId: string;
  productName: string;
  sku: string;
  supplierId: string | null;
  supplierName: string | null;
  status: RecommendationStatus;
  weeklyRate: number;
  historyWeeks: number;
  weeksMissing: number;
  stock: number;
  reorderPoint: number;
  pendingQuantity: number;
  suggestedQuantity: number;
  approvedQuantity: number;
  adjusted: boolean;
  explanation: string;
}

export interface ReplenishmentSettings {
  coverageDays: number;
  safetyDays: number;
  policy: string;
}

export type AlertType = 'LOW_STOCK' | 'EXPIRING';

export interface StoreAlert {
  id: string;
  type: AlertType;
  productId: string;
  productName: string;
  message: string;
  createdAt: string;
  readAt: string | null;
}

export type OrderStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';

export interface OrderSummary {
  id: string;
  supplierId: string;
  supplierName: string;
  status: OrderStatus;
  createdAt: string;
  issuedAt: string | null;
  acceptedAt: string | null;
  total: number;
  lineCount: number;
}

export interface OrderLine {
  lineNo: number;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  receivedQuantity: number;
  pendingQuantity: number;
  priceSnapshot: number;
}

export interface QuantityLine {
  productId: string;
  quantity: number;
}

export interface Receipt {
  receiptId: string;
  receivedAt: string;
  status: 'PENDING' | 'CONFIRMED';
  lines: QuantityLine[];
}

export interface Order {
  id: string;
  supplierId: string;
  supplierName: string;
  supplierRegistered: boolean;
  status: OrderStatus;
  createdAt: string;
  issuedAt: string | null;
  acceptedAt: string | null;
  total: number;
  lines: OrderLine[];
  receipts: Receipt[];
}

export interface OrderSending {
  order: Order;
  channel: 'PLATFORM' | 'WHATSAPP';
  whatsappUrl: string | null;
  message: string;
}

// Supplier & Distribution

export interface Supplier {
  id: string;
  name: string;
  contact: string | null;
  phone: string | null;
  registered: boolean;
  authorized: boolean;
}

export interface NewSupplier {
  name: string;
  contact: string;
  phone: string;
}

export interface DirectorySupplier {
  id: string;
  name: string;
  contact: string | null;
}

export interface SupplierProfile {
  id: string;
  name: string;
  contact: string | null;
  phone: string | null;
  registered: boolean;
}

export interface PortfolioStore {
  storeId: string;
  name: string;
  zone: string;
  authorizedAt: string;
}

export type PurchaseRequestStatus = 'PENDING' | 'ACCEPTED';

export interface PurchaseRequestLine {
  lineNo: number;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  priceSnapshot: number;
}

export interface PurchaseRequest {
  orderId: string;
  storeId: string;
  storeName: string;
  zone: string;
  status: PurchaseRequestStatus;
  issuedAt: string;
  acceptedAt: string | null;
  total: number;
  lines: PurchaseRequestLine[];
}

// Analytics

export interface ZoneRotation {
  zone: string;
  stores: number;
  unitsSold: number;
  revenue: number;
  weeklyUnits: number;
}

export interface ProductRotation {
  sku: string;
  productName: string;
  unitsSold: number;
  weeklyUnits: number;
}

export interface StoreAtRisk {
  storeId: string;
  storeName: string;
  zone: string;
  productId: string;
  productName: string;
  stock: number;
  reorderPoint: number;
  dailyUnits: number;
  daysOfCover: number;
}

export interface Rotation {
  supplierId: string;
  from: string;
  to: string;
  weeks: number;
  zones: ZoneRotation[];
  products: ProductRotation[];
  storesAtRisk: StoreAtRisk[];
}
