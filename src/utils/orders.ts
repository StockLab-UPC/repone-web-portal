import type { OrderStatus } from '../api/types';

export const ORDER_STATUSES: OrderStatus[] = ['DRAFT', 'SENT', 'ACCEPTED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'];

export const orderStatusLabel: Record<OrderStatus, string> = {
  DRAFT: 'Borrador',
  SENT: 'Enviado',
  ACCEPTED: 'Aceptado',
  PARTIALLY_RECEIVED: 'Recibido en parte',
  RECEIVED: 'Recibido',
  CANCELLED: 'Cancelado',
};

export const orderStatusBadge: Record<OrderStatus, string> = {
  DRAFT: 'muted',
  SENT: 'brand',
  ACCEPTED: 'ok',
  PARTIALLY_RECEIVED: 'amber',
  RECEIVED: 'ok',
  CANCELLED: 'muted',
};
