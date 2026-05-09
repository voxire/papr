import type { RawInput } from '../types/index.js';

/**
 * InputAdapter — responsible for normalizing diverse input sources into a
 * unified RawInput. Examples: file path → buffer, URL → buffer, stream → buffer.
 */
export interface InputAdapter {
  readonly name: string;

  /**
   * Returns true if this adapter can handle the given source.
   */
  canHandle(source: unknown): boolean;

  /**
   * Normalize the source into a RawInput.
   */
  load(source: unknown): Promise<RawInput>;
}
