import { shallowRef } from 'vue';

export interface Toast {
  id: number;
  title: string;
  description?: string;
}

let sequence = 0;

export const currentToast = shallowRef<Toast | null>(null);

export function toast(title: string, description?: string): void {
  currentToast.value = { id: ++sequence, title, description };
}

export function dismissToast(): void {
  currentToast.value = null;
}
