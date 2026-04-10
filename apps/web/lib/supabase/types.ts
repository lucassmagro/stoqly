// Este arquivo será gerado automaticamente pelo Supabase CLI:
// supabase gen types typescript --local > lib/supabase/types.ts
//
// Por enquanto, definição manual para desenvolvimento inicial

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      tenants: {
        Row: {
          id: string
          slug: string
          name: string
          business_type: string
          custom_categories: string[]
          custom_units: string[]
          onboarding_completed: boolean
          plan: 'starter' | 'pro' | 'business'
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_status: string
          ai_messages_used: number
          ai_messages_limit: number
          created_at: string
        }
        Insert: {
          id: string
          slug: string
          name: string
          business_type: string
          custom_categories?: string[]
          custom_units?: string[]
          onboarding_completed?: boolean
          plan?: 'starter' | 'pro' | 'business'
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string
          ai_messages_used?: number
          ai_messages_limit?: number
        }
        Update: Partial<Database['public']['Tables']['tenants']['Insert']>
      }
      products: {
        Row: {
          id: string
          tenant_id: string
          name: string
          category: string
          unit: string
          cost_price: number | null
          sell_price: number
          stock_current: number
          stock_min: number
          stock_max: number | null
          barcode: string | null
          photo_url: string | null
          active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          name: string
          category: string
          unit?: string
          cost_price?: number | null
          sell_price: number
          stock_current?: number
          stock_min?: number
          stock_max?: number | null
          barcode?: string | null
          photo_url?: string | null
          active?: boolean
        }
        Update: Partial<Database['public']['Tables']['products']['Insert']>
      }
      sales: {
        Row: {
          id: string
          tenant_id: string
          user_id: string
          channel: 'counter' | 'agent' | 'whatsapp' | 'ifood'
          payment_method: 'cash' | 'pix' | 'debit' | 'credit'
          subtotal: number
          discount: number
          total: number
          status: 'confirmed' | 'cancelled' | 'edited'
          cancel_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          user_id: string
          channel?: 'counter' | 'agent' | 'whatsapp' | 'ifood'
          payment_method: 'cash' | 'pix' | 'debit' | 'credit'
          subtotal: number
          discount?: number
          total: number
          status?: 'confirmed' | 'cancelled' | 'edited'
          cancel_reason?: string | null
        }
        Update: Partial<Database['public']['Tables']['sales']['Insert']>
      }
      sale_items: {
        Row: {
          id: string
          sale_id: string
          product_id: string
          quantity: number
          unit_price: number
          total: number
        }
        Insert: {
          id?: string
          sale_id: string
          product_id: string
          quantity: number
          unit_price: number
          total: number
        }
        Update: Partial<Database['public']['Tables']['sale_items']['Insert']>
      }
      stock_movements: {
        Row: {
          id: string
          tenant_id: string
          product_id: string
          user_id: string
          type: 'purchase' | 'sale' | 'loss' | 'adjustment'
          quantity: number
          reason: string | null
          sale_id: string | null
          unit_cost: number | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          product_id: string
          user_id: string
          type: 'purchase' | 'sale' | 'loss' | 'adjustment'
          quantity: number
          reason?: string | null
          sale_id?: string | null
          unit_cost?: number | null
        }
        Update: Partial<Database['public']['Tables']['stock_movements']['Insert']>
      }
      chat_sessions: {
        Row: {
          id: string
          tenant_id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          user_id: string
        }
        Update: Partial<Database['public']['Tables']['chat_sessions']['Insert']>
      }
      audit_logs: {
        Row: {
          id: string
          tenant_id: string
          user_id: string | null
          action: string
          table_name: string
          record_id: string | null
          old_value: Json | null
          new_value: Json | null
          ip_address: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          user_id?: string | null
          action: string
          table_name: string
          record_id?: string | null
          old_value?: Json | null
          new_value?: Json | null
          ip_address?: string | null
        }
        Update: never // audit_logs são imutáveis
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_tenant_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']

export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']
