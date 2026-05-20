/// <reference types="vite/client" />

declare module "stockfish" {
  export default function initStockfish(flavor?: string): Promise<{
    sendCommand(command: string): void;
  }>;
}
