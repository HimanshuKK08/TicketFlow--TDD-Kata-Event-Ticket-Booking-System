const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';

export const getApiBaseUrl = () =>
  (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, '');

export const TOKEN_STORAGE_KEY = 'etbs_auth_token';
export const USER_STORAGE_KEY = 'etbs_auth_user';

export class ApiError extends Error {
  constructor(status, message, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

let onUnauthorizedCallback = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorizedCallback = handler;
};

/**
 * Centralized Fetch wrapper attaching JWT and normalizing backend error responses.
 */
export const apiRequest = async (path, options = {}) => {
  const { method = 'GET', body, token, headers = {} } = options;

  const authToken =
    token !== undefined ? token : localStorage.getItem(TOKEN_STORAGE_KEY);

  const requestHeaders = {
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (authToken) {
    requestHeaders.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const message =
      (data && data.message) || `Request failed with status ${response.status}`;
    if (response.status === 401 && onUnauthorizedCallback && authToken) {
      onUnauthorizedCallback();
    }
    throw new ApiError(response.status, message, data);
  }

  return data;
};
