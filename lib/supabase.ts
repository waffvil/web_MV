import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://cnsfzyqyvqwzwsmsqyqz.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_9wg3dN1xoj7qoGsXlCKV1A_6Faors8Y'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

export type Pair = {
  id: string
  code: string
  creator_id: string
  partner_id: string | null
  created_at: string
}

export type Drawing = {
  id: string
  pair_id: string
  sender_id: string
  image_path: string
  created_at: string
}
