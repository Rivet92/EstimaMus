/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_LEGAL_ENTITY_TYPE?: string
  readonly VITE_LEGAL_NAME?: string
  readonly VITE_LEGAL_TAX_ID?: string
  readonly VITE_LEGAL_ADDRESS?: string
  readonly VITE_LEGAL_EMAIL?: string
  readonly VITE_LEGAL_PHONE?: string
  readonly VITE_LEGAL_REGISTRY_DATA?: string
  readonly VITE_LEGAL_LAST_UPDATED?: string
  readonly VITE_LEGAL_TERMS_VERSION?: string
  readonly VITE_CF_ANALYTICS_TOKEN?: string
  readonly VITE_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
