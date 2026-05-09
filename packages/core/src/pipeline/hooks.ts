import type { HookContext, HookName } from '../types/index.js';
import type { HookHandler, HookPayloadMap, HookRegistry } from '../interfaces/plugin.js';

/**
 * InternalHookBus — manages lifecycle hook subscriptions and emission.
 * This is an internal implementation not exposed to end users.
 */
export class InternalHookBus implements HookRegistry {
  private readonly handlers = new Map<string, Set<HookHandler<unknown>>>();

  on<K extends HookName>(hook: K, handler: HookHandler<HookPayloadMap[K]>): void {
    if (!this.handlers.has(hook)) {
      this.handlers.set(hook, new Set());
    }
    this.handlers.get(hook)!.add(handler as unknown as HookHandler<unknown>);
  }

  off<K extends HookName>(hook: K, handler: HookHandler<HookPayloadMap[K]>): void {
    this.handlers.get(hook)?.delete(handler as unknown as HookHandler<unknown>);
  }

  async emit<T>(context: HookContext<T>): Promise<void> {
    const handlers = this.handlers.get(context.hookName);
    if (!handlers || handlers.size === 0) return;

    for (const handler of handlers) {
      await (handler as HookHandler<T>)(context);
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}
