export type OrderStatus = 'baru' | 'diseduh' | 'siap' | 'diambil';

export interface BoardOrderItem {
  menuId: number;
  name: string;
  price: number;
  qty: number;
}

export interface BoardOrder {
  id: number;
  dailyNumber: number;
  customer: string;
  note: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  items: BoardOrderItem[];
}

export interface TicketMeta {
  error?: string;
  pending?: boolean;
}

export type TicketMetaMap = Record<string, TicketMeta>;

export const STATUSES: readonly OrderStatus[];
export const NEXT_STATUS: Record<OrderStatus, OrderStatus | null>;
export const ACTION_LABEL: Record<OrderStatus, string | null>;
export const STATUS_LABEL: Record<OrderStatus, string>;

export function groupOrders(orders: readonly BoardOrder[]): Record<OrderStatus, BoardOrder[]>;
export function statusStamp(status: OrderStatus): string;
export function ticketHtml(order: BoardOrder, meta?: TicketMeta): string;
export function boardColumnEmpty(status: OrderStatus): string;
export function columnHtml(
  status: OrderStatus,
  orders: readonly BoardOrder[],
  meta?: TicketMetaMap,
): string;
export function boardHtml(orders: readonly BoardOrder[], meta?: TicketMetaMap): string;
export function boardSignature(orders: readonly BoardOrder[], meta?: TicketMetaMap): string;
