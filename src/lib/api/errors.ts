import axios from 'axios';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string | number,
    readonly requestId?: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!axios.isAxiosError(error)) {
    return new ApiError(error instanceof Error ? error.message : 'Unknown request error');
  }

  const status = error.response?.status;
  const body = error.response?.data as
    | {
        code?: string | number;
        message?: string;
        details?: Record<string, unknown>;
        error?: { code?: string | number; message?: string; request_id?: string };
      }
    | undefined;
  const gatewayError = body?.error;
  return new ApiError(
    gatewayError?.message ?? body?.message ?? error.message ?? 'Request failed',
    status,
    gatewayError?.code ?? body?.code,
    gatewayError?.request_id,
    body?.details,
  );
}
