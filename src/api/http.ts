import { session, signOut } from '../session/session';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

/** Error in the single format of the backend: code, message and correlationId. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly correlationId: string | null,
  ) {
    super(message);
  }
}

function parse(text: string): { code?: string; message?: string; correlationId?: string } | null {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    // A proxy or a stopped service can answer with HTML or plain text.
    return null;
  }
}

function fallbackMessage(status: number): string {
  if (status === 502 || status === 503 || status === 504) {
    return 'Este servicio de Repone no está disponible en este momento. Intente otra vez en unos minutos.';
  }
  return 'Ocurrió un error inesperado.';
}

/** JSON body by default; a FormData body is sent as multipart and the browser sets its boundary. */
export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const headers: Record<string, string> = {};
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (session.token) headers.Authorization = `Bearer ${session.token}`;
  let response: Response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'No hay conexión con Repone. Revise su internet e intente otra vez.', null);
  }
  const text = await response.text();
  if (!response.ok) {
    const data = parse(text);
    if (response.status === 401 && session.token) signOut();
    throw new ApiError(
      response.status,
      data?.code ?? 'UNEXPECTED_ERROR',
      data?.message ?? fallbackMessage(response.status),
      data?.correlationId ?? response.headers.get('X-Correlation-Id'),
    );
  }
  return (text ? JSON.parse(text) : null) as T;
}
