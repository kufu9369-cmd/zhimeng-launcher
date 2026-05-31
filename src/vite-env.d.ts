/// <reference types="vite/client" />

export {};

declare global {
  interface Window {
    native?: {
      ping: (payload?: unknown) => Promise<{ ok: boolean; echo: unknown; ts: number }>;
      preferencesGet: () => Promise<unknown>;
      preferencesSet: (patch: unknown) => Promise<unknown>;
      secureGetApiKey: () => Promise<string>;
      secureSetApiKey: (value: string) => Promise<boolean>;
      selectDirectory: () => Promise<string>;
      jobsList: () => Promise<unknown[]>;
      jobsCreate: (req: unknown) => Promise<string>;
      jobsCancel: (jobId: string) => Promise<boolean>;
      onJobUpdate: (handler: (payload: unknown) => void) => () => void;
      getFilePath: (file: File) => string;
    };
  }
}
