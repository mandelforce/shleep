declare module 'virtual:shleep-content' {
  import type { GameContent } from '../engine/types';
  import type { InkFileResult } from '../engine/dialogue/inkCompiler';
  export const content: GameContent;
  export const compiledInk: Record<string, InkFileResult>;
}
