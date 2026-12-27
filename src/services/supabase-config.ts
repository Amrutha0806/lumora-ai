// Public project connection settings, intentionally safe to include in a browser bundle.
// Never place a service_role key or other secret in a VITE_ variable.
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://bqkbcssegmesucrboajm.supabase.co";
export const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_RR1sIVExnDtsivmRhGJhcg_SM1OXyu1";
