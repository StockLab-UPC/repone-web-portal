const LIMA = 'America/Lima';

const moneyFormat = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });
const numberFormat = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: LIMA });
const dateTimeFormat = new Intl.DateTimeFormat('es-PE', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: LIMA,
});
const longDayFormat = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: LIMA });

export const money = (value: number) => moneyFormat.format(value);

export const decimal = (value: number) => numberFormat.format(value);

export const shortDate = (iso: string | null | undefined) => (iso ? dateFormat.format(new Date(iso)) : '—');

/** A calendar date (YYYY-MM-DD) shown as is, without shifting it to another time zone. */
export function calendarDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

export const dateTime = (iso: string | null | undefined) => (iso ? dateTimeFormat.format(new Date(iso)) : '—');

export function longToday(): string {
  const text = longDayFormat.format(new Date());
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Today in Lima as YYYY-MM-DD, the business day the backend uses for daily summaries. */
export function limaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: LIMA }).format(new Date());
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
