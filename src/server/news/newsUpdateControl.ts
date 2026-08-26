const inFlightById = new Map<string, AbortController>();

export function beginNewsUpdate(updateId: string): AbortSignal {
  const existing = inFlightById.get(updateId);
  existing?.abort();

  const controller = new AbortController();
  inFlightById.set(updateId, controller);
  return controller.signal;
}

export function stopNewsUpdate(updateId?: string): boolean {
  if (updateId) {
    const controller = inFlightById.get(updateId);
    if (!controller) {
      return false;
    }
    controller.abort();
    return true;
  }

  let aborted = false;
  for (const controller of inFlightById.values()) {
    controller.abort();
    aborted = true;
  }
  return aborted;
}

export function finishNewsUpdate(updateId: string): void {
  inFlightById.delete(updateId);
}
