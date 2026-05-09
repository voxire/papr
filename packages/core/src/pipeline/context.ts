import { randomUUID } from 'crypto';

/**
 * PipelineContext — carries state and metadata across pipeline stages.
 * Each pipeline run gets a fresh context instance.
 */
export class PipelineContext {
  readonly id: string;
  readonly startedAt: number;
  readonly metadata: Record<string, unknown>;

  constructor(metadata: Record<string, unknown> = {}) {
    this.id = randomUUID();
    this.startedAt = Date.now();
    this.metadata = metadata;
  }

  elapsedMs(): number {
    return Date.now() - this.startedAt;
  }
}
