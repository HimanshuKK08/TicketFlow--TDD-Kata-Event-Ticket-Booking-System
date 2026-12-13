import { apiRequest } from './apiClient';

export const registerUser = ({ name, email, password }) =>
  apiRequest('/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });

export const loginUser = ({ email, password }) =>
  apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
