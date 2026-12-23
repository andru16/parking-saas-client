import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { RouteErrorPage } from '@/pages/RouteErrorPage';

describe('RouteErrorPage', () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('muestra fallback en español con botón Recargar página', async () => {
    sessionStorage.setItem('parking_saas_stale_chunk_reload_at', String(Date.now()));

    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <div>ok</div>,
          errorElement: <RouteErrorPage />,
          loader: () => {
            throw new TypeError(
              'Failed to fetch dynamically imported module: https://parking-saas-client.vercel.app/assets/DashboardPage-abc.js',
            );
          },
        },
      ],
      { initialEntries: ['/'] },
    );

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: /no se pudo cargar la página/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /recargar página/i })).toBeInTheDocument();
  });
});
