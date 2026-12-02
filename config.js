// Public browser configuration. Supabase anon keys are designed for client use;
// protect all data with Row Level Security. NEVER place service-role keys here.
export const CONFIG = {
  brandName: 'Velvet Cup Coffee Co.',
  parentBrand: 'AR Industries',
  tagline: 'good vibes. great coffee.',
  currency: 'INR',
  currencySymbol: '₹',
  supabaseUrl: '',       // https://YOUR-PROJECT.supabase.co
  supabaseAnonKey: '',   // Supabase anon/public key (never service_role)
  ownerEmail: '',        // verified shop email, e.g. hello@yourdomain.com
  ownerWhatsapp: '',     // international digits only, e.g. 919XXXXXXXXX
  appleAuthEnabled: false
};
