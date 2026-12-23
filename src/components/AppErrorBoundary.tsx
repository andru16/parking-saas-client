import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  hasRecentStaleChunkReload,
  isChunkLoadError,
  reloadOnceForStaleChunk,
} from '@/utils/staleChunkReload';

interface Props {
  children: ReactNode;
}

interface State {
  error: unknown;
}

function Fallback({
  title,
  subtitle,
  detail,
}: {
  title: string;
  subtitle: string;
  detail: string;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-primary-50 px-4">
      <div className="w-full max-w-md rounded-xl bg-white border border-gray-200 shadow-sm p-6 text-center space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <p className="text-sm text-gray-600">{subtitle}</p>
        <p className="text-sm text-gray-600">{detail}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex w-full justify-center rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
        >
          Recargar página
        </button>
      </div>
    </div>
  );
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    void info;
    if (isChunkLoadError(error) && !hasRecentStaleChunkReload()) {
      reloadOnceForStaleChunk();
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const chunkError = isChunkLoadError(error);
    const alreadyReloaded = hasRecentStaleChunkReload();

    if (chunkError && !alreadyReloaded) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-primary-50 px-4">
          <div className="w-full max-w-md rounded-xl bg-white border border-gray-200 shadow-sm p-6 text-center space-y-4">
            <div className="mx-auto h-8 w-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
            <h1 className="text-2xl font-bold text-gray-900">Actualizando la aplicación</h1>
            <p className="text-sm text-gray-600">Hay una nueva versión disponible. Recargando…</p>
          </div>
        </div>
      );
    }

    return (
      <Fallback
        title={chunkError ? 'No se pudo cargar la página' : 'Ha ocurrido un error'}
        subtitle={
          chunkError
            ? 'La aplicación se actualizó y esta pestaña necesita recargarse.'
            : 'Intente recargar la página. Si el problema continúa, vuelva más tarde.'
        }
        detail={
          chunkError
            ? 'Pulse el botón para obtener la versión más reciente.'
            : error instanceof Error
              ? error.message
              : 'Ocurrió un error inesperado.'
        }
      />
    );
  }
}
