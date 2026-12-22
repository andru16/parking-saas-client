import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ElapsedTime } from './ElapsedTime';

describe('ElapsedTime', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra el tiempo real al montar y avanza cada segundo', () => {
    const startedAt = new Date('2026-12-22T11:59:34.000Z');
    render(<ElapsedTime from={startedAt} />);

    expect(screen.getByText('26s')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText('27s')).toBeInTheDocument();
  });
});
