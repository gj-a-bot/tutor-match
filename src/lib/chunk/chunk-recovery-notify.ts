/** 供 error boundary / 非 React 环境在 reload 前触发 toast */

let globalChunkNotify: ((message: string) => void) | null = null;

export function bindGlobalChunkRecovery(fn: ((message: string) => void) | null) {
  globalChunkNotify = fn;
}

export function toastChunkRecoveryGlobal(message: string) {
  globalChunkNotify?.(message);
}
