import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import {
  hasRecentStaleChunkReload,
  isChunkLoadError,
  reloadOnceForStaleChunk,
} from '@/utils/staleChunkReload';

function describeError(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return error.statusText || `Error ${error.status}`;
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Ocurrió un error inesperado.';
}

export function RouteErrorPage() {
  const error = useRouteError();
  const chunkError = isChunkLoadError(error);
  const alreadyReloaded = hasRecentStaleChunkReload();
  const shouldAutoReload = chunkError && !alreadyReloaded;

  useEffect(() => {
    if (shouldAutoReload) {
      reloadOnceForStaleChunk();
    }
  }, [shouldAutoReload]);

  if (shouldAutoReload) {
    return (
      <AuthLayout title="Actualizando la aplicación" subtitle="Hay una nueva versión disponible.">
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm p-6 text-center space-y-4">
          <div className="mx-auto h-8 w-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-600">Estamos recargando la página para aplicar los cambios.</p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={chunkError ? 'No se pudo cargar la página' : 'Ha ocurrido un error'}
      subtitle={
        chunkError
          ? 'La aplicación se actualizó y esta pestaña necesita recargarse.'
          : 'Intente recargar la página. Si el problema continúa, vuelva más tarde.'
      }
    >
      <div className="rounded-xl bg-white border border-gray-200 shadow-sm p-6 text-center space-y-4">
        <p className="text-sm text-gray-600">
          {chunkError
            ? 'Pulse el botón para obtener la versión más reciente.'
            : describeError(error)}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex w-full justify-center rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
        >
          Recargar página
        </button>
      </div>
    </AuthLayout>
  );
}
