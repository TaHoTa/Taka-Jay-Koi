// ─────────────────────────────────────────────────────────────
//  টাকা যায় কই? — settings you fill in
// ─────────────────────────────────────────────────────────────

// 1) Supabase (Project Settings → API Keys / Data API).
//    Leave SUPABASE_URL empty ("") to run in DEMO mode: everything stays on this one phone.
export const SUPABASE_URL = "https://bfgdcrmytaxnbfgntqgd.supabase.co";            // e.g. "https://abcdxyz.supabase.co"
export const SUPABASE_ANON_KEY = "sb_publishable_ecJZqtUeG1PfAy7ISh8agg_epb-r95C";       // the publishable / anon key (safe to put in the app)

// 2) Admins are set in the database, not here:
//    insert into public.admins(email) values ('you@example.com');   (see supabase.sql)

// 3) The bKash number users send money to.
export const BKASH_NUMBER = "01675291441";

// 4) Pricing & limits
export const PRO_PRICE = 89;        // ৳, one time. Must match supabase.sql (payments.amount check)
export const TRIAL_DAYS = 15;       // counted from the day the app is first opened on the phone (also in supabase.sql → trial_days)
export const FREE_BOOKS = 1;        // shared books a free user can create (also in supabase.sql → free_books)
export const FREE_MEMBERS = 4;      // people in a book whose owner is on the free plan (also in supabase.sql → free_members)
export const FREE_CATS = 20;       // categories allowed on the free plan (targets are unlimited & free)

// 5) Payment method. "manual-bkash" now; later swap to a gateway module (see payments.js).
export const PAYMENT_METHOD = "manual-bkash";

export const APP_VERSION = "2.2.1";
