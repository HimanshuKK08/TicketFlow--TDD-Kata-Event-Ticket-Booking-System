import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/apiClient';

const renderWithAuth = (initialEntries = ['/']) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );

describe('Authentication & Route Protection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from protected routes to /login', () => {
    renderWithAuth(['/events']);
    expect(screen.getByRole('heading', { name: /login/i })).toBeInTheDocument();
  });

  it('logs in a user, stores token/user, and redirects to /events', async () => {
    global.fetch = vi.fn().mockImplementation((url) => {
      if (url.endsWith('/auth/login')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            token: 'test-jwt',
            user: {
              id: 'u1',
              name: 'Alice',
              email: 'alice@example.com',
              role: 'user',
            },
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ events: [] }),
      });
    });

    renderWithAuth(['/login']);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'alice@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('test-jwt');
    });

    expect(
      await screen.findByRole('button', { name: /all categories/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /^manage events$/i })
    ).not.toBeInTheDocument();
  });

  it('denies access to /admin/events for regular users', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'user-jwt');
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({ id: 'u1', name: 'Alice', role: 'user' })
    );

    renderWithAuth(['/admin/events']);
    expect(screen.getByText(/access denied/i)).toBeInTheDocument();
  });

  it('displays registration validation errors from backend', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      headers: { get: () => 'application/json' },
      json: async () => ({
        status: 'error',
        message: 'Email is already registered',
      }),
    });

    renderWithAuth(['/register']);

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: 'Alice' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'alice@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /register/i }));

    expect(
      await screen.findByText('Email is already registered')
    ).toBeInTheDocument();
  });
});
