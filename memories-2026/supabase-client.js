import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const { url, publishableKey } = window.SUPABASE_CONFIG || {};

export const supabase = url && publishableKey
  ? createClient(url, publishableKey)
  : null;
