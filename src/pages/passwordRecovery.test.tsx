import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { ResetPasswordPage } from './ResetPasswordPage';

describe('Páginas de recuperación de contraseña', () => {
  it('ForgotPasswordPage renderiza formulario funcional sin texto "disponible próximamente"', () => {
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );
    expect(screen.queryByText(/disponible próximamente/i)).toBeNull();
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /enviar enlace de recuperación/i })).toBeInTheDocument();
  });

  it('ResetPasswordPage renderiza formulario cuando llega token en query', () => {
    render(
      <MemoryRouter initialEntries={['/restablecer-contrasena?token=abcdef1234567890abcdef']}>
        <ResetPasswordPage />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText(/^nueva contraseña$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirmar nueva contraseña/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /guardar nueva contraseña/i })).toBeInTheDocument();
  });
});
