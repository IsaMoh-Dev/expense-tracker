/// <reference types="vite/client" />
/**
 * This file tells TypeScript about Vite-specific globals:
 *   - import.meta.env  (VITE_* environment variables)
 *   - import.meta.hot  (HMR hot reload API)
 *
 * Add custom env variable types here:
 */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
