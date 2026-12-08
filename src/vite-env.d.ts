/// <reference types="vite/client" />
declare const __BUILD_DATE__: string

interface ImportMetaEnv {
  /** Base URL of the AI chat backend. Unset = mock answers (see docs/website-plan.md). */
  readonly VITE_CHAT_API_URL?: string
}
