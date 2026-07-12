export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          kind: string
          message: string
          payload: Json | null
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind: string
          message: string
          payload?: Json | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          message?: string
          payload?: Json | null
        }
        Relationships: []
      }
      api_integrations: {
        Row: {
          config: Json
          enabled: boolean
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          config?: Json
          enabled?: boolean
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          config?: Json
          enabled?: boolean
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      banners: {
        Row: {
          active: boolean
          created_at: string
          id: string
          image_url: string
          link_url: string | null
          slot: string
          sort_order: number
          title: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          image_url: string
          link_url?: string | null
          slot: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          image_url?: string
          link_url?: string | null
          slot?: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      bbix_orders: {
        Row: {
          cost: number
          created_at: string
          currency: string
          delivered_at: string | null
          duration_days: number
          id: string
          last_error: string | null
          paid_at: string | null
          password: string
          payment_ref: string | null
          payment_url: string | null
          proxy_expires_at: string | null
          proxy_id: number | null
          proxy_ip: string | null
          proxy_port: number | null
          proxy_protocol: string | null
          proxy_server_name: string | null
          server_id: number | null
          speed: number
          status: string
          tag: string | null
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          cost?: number
          created_at?: string
          currency?: string
          delivered_at?: string | null
          duration_days?: number
          id?: string
          last_error?: string | null
          paid_at?: string | null
          password: string
          payment_ref?: string | null
          payment_url?: string | null
          proxy_expires_at?: string | null
          proxy_id?: number | null
          proxy_ip?: string | null
          proxy_port?: number | null
          proxy_protocol?: string | null
          proxy_server_name?: string | null
          server_id?: number | null
          speed?: number
          status?: string
          tag?: string | null
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          cost?: number
          created_at?: string
          currency?: string
          delivered_at?: string | null
          duration_days?: number
          id?: string
          last_error?: string | null
          paid_at?: string | null
          password?: string
          payment_ref?: string | null
          payment_url?: string | null
          proxy_expires_at?: string | null
          proxy_id?: number | null
          proxy_ip?: string | null
          proxy_port?: number | null
          proxy_protocol?: string | null
          proxy_server_name?: string | null
          server_id?: number | null
          speed?: number
          status?: string
          tag?: string | null
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          discount_amount: number
          discount_type: string
          expires_at: string | null
          id: string
          min_purchase: number | null
          product_ids: string[] | null
          updated_at: string
          usage_limit: number | null
          used_count: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          discount_amount: number
          discount_type?: string
          expires_at?: string | null
          id?: string
          min_purchase?: number | null
          product_ids?: string[] | null
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          discount_amount?: number
          discount_type?: string
          expires_at?: string | null
          id?: string
          min_purchase?: number | null
          product_ids?: string[] | null
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
        }
        Relationships: []
      }
      faq_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      faq_items: {
        Row: {
          answer_html: string
          category_id: string
          created_at: string
          id: string
          question: string
          sort_order: number
        }
        Insert: {
          answer_html?: string
          category_id: string
          created_at?: string
          id?: string
          question: string
          sort_order?: number
        }
        Update: {
          answer_html?: string
          category_id?: string
          created_at?: string
          id?: string
          question?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "faq_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "faq_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      game_topup_orders: {
        Row: {
          catalogue_name: string
          charname: string | null
          cost: number
          created_at: string
          currency: string
          delivery_items: Json | null
          game_code: string
          game_name: string | null
          id: string
          last_error: string | null
          player_id: string
          player_name: string | null
          provider_order_id: number | null
          remark: string | null
          server_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          catalogue_name: string
          charname?: string | null
          cost: number
          created_at?: string
          currency?: string
          delivery_items?: Json | null
          game_code: string
          game_name?: string | null
          id?: string
          last_error?: string | null
          player_id: string
          player_name?: string | null
          provider_order_id?: number | null
          remark?: string | null
          server_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          catalogue_name?: string
          charname?: string | null
          cost?: number
          created_at?: string
          currency?: string
          delivery_items?: Json | null
          game_code?: string
          game_name?: string | null
          id?: string
          last_error?: string | null
          player_id?: string
          player_name?: string | null
          provider_order_id?: number | null
          remark?: string | null
          server_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      license_keys: {
        Row: {
          created_at: string
          current_activations: number
          delivery_limit: number | null
          expires_at: string | null
          id: string
          license_key: string
          max_activations: number | null
          product_id: string
          used_at: string | null
          used_in_order_id: string | null
          variation_id: string | null
        }
        Insert: {
          created_at?: string
          current_activations?: number
          delivery_limit?: number | null
          expires_at?: string | null
          id?: string
          license_key: string
          max_activations?: number | null
          product_id: string
          used_at?: string | null
          used_in_order_id?: string | null
          variation_id?: string | null
        }
        Update: {
          created_at?: string
          current_activations?: number
          delivery_limit?: number | null
          expires_at?: string | null
          id?: string
          license_key?: string
          max_activations?: number | null
          product_id?: string
          used_at?: string | null
          used_in_order_id?: string | null
          variation_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "license_keys_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "license_keys_variation_id_fkey"
            columns: ["variation_id"]
            isOneToOne: false
            referencedRelation: "product_variations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          message: string | null
          read_by: string[] | null
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          message?: string | null
          read_by?: string[] | null
          title: string
          type: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          message?: string | null
          read_by?: string[] | null
          title?: string
          type?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          custom_fields: Json
          id: string
          image_url: string | null
          order_id: string
          price: number
          product_id: string | null
          product_name: string
          quantity: number
          total: number
          variation_id: string | null
          variation_name: string | null
        }
        Insert: {
          created_at?: string
          custom_fields?: Json
          id?: string
          image_url?: string | null
          order_id: string
          price: number
          product_id?: string | null
          product_name: string
          quantity?: number
          total: number
          variation_id?: string | null
          variation_name?: string | null
        }
        Update: {
          created_at?: string
          custom_fields?: Json
          id?: string
          image_url?: string | null
          order_id?: string
          price?: number
          product_id?: string | null
          product_name?: string
          quantity?: number
          total?: number
          variation_id?: string | null
          variation_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variation_id_fkey"
            columns: ["variation_id"]
            isOneToOne: false
            referencedRelation: "product_variations"
            referencedColumns: ["id"]
          },
        ]
      }
      order_notes: {
        Row: {
          admin_id: string | null
          content: string
          created_at: string
          id: string
          order_id: string
          visible_to_customer: boolean
        }
        Insert: {
          admin_id?: string | null
          content: string
          created_at?: string
          id?: string
          order_id: string
          visible_to_customer?: boolean
        }
        Update: {
          admin_id?: string | null
          content?: string
          created_at?: string
          id?: string
          order_id?: string
          visible_to_customer?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "order_notes_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          from_status: string | null
          id: string
          note: string | null
          order_id: string
          to_status: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          order_id: string
          to_status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          order_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          billing_city: string | null
          billing_country: string | null
          billing_first_name: string | null
          billing_last_name: string | null
          coupon_code: string | null
          coupon_discount: number | null
          created_at: string
          currency: string
          custom_fields: Json
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          discount: number
          id: string
          order_notes: string | null
          order_number: string
          payment_method: string | null
          payment_payload: Json | null
          payment_status: string | null
          status: string
          subtotal: number
          total: number
          transaction_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          billing_city?: string | null
          billing_country?: string | null
          billing_first_name?: string | null
          billing_last_name?: string | null
          coupon_code?: string | null
          coupon_discount?: number | null
          created_at?: string
          currency?: string
          custom_fields?: Json
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount?: number
          id?: string
          order_notes?: string | null
          order_number: string
          payment_method?: string | null
          payment_payload?: Json | null
          payment_status?: string | null
          status?: string
          subtotal?: number
          total?: number
          transaction_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          billing_city?: string | null
          billing_country?: string | null
          billing_first_name?: string | null
          billing_last_name?: string | null
          coupon_code?: string | null
          coupon_discount?: number | null
          created_at?: string
          currency?: string
          custom_fields?: Json
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount?: number
          id?: string
          order_notes?: string | null
          order_number?: string
          payment_method?: string | null
          payment_payload?: Json | null
          payment_status?: string | null
          status?: string
          subtotal?: number
          total?: number
          transaction_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      product_options: {
        Row: {
          field_name: string
          id: string
          placeholder: string | null
          product_id: string
          required: boolean
          sort_order: number
        }
        Insert: {
          field_name: string
          id?: string
          placeholder?: string | null
          product_id: string
          required?: boolean
          sort_order?: number
        }
        Update: {
          field_name?: string
          id?: string
          placeholder?: string | null
          product_id?: string
          required?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_options_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_seo: {
        Row: {
          focus_keyphrase: string | null
          meta_description: string | null
          product_id: string
          seo_title: string | null
          slug: string | null
          updated_at: string
        }
        Insert: {
          focus_keyphrase?: string | null
          meta_description?: string | null
          product_id: string
          seo_title?: string | null
          slug?: string | null
          updated_at?: string
        }
        Update: {
          focus_keyphrase?: string | null
          meta_description?: string | null
          product_id?: string
          seo_title?: string | null
          slug?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_seo_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_topup_packages: {
        Row: {
          amount_usd: number
          base_price_bdt: number
          catalogue_name: string
          created_at: string
          custom_price_bdt: number | null
          id: string
          is_active: boolean
          product_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          amount_usd: number
          base_price_bdt: number
          catalogue_name: string
          created_at?: string
          custom_price_bdt?: number | null
          id?: string
          is_active?: boolean
          product_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          amount_usd?: number
          base_price_bdt?: number
          catalogue_name?: string
          created_at?: string
          custom_price_bdt?: number | null
          id?: string
          is_active?: boolean
          product_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_topup_packages_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variations: {
        Row: {
          created_at: string
          icon_url: string | null
          id: string
          name: string
          product_id: string
          regular_price: number
          sale_price: number | null
          sort_order: number
          stock_qty: number | null
          stock_status: string
        }
        Insert: {
          created_at?: string
          icon_url?: string | null
          id?: string
          name: string
          product_id: string
          regular_price: number
          sale_price?: number | null
          sort_order?: number
          stock_qty?: number | null
          stock_status?: string
        }
        Update: {
          created_at?: string
          icon_url?: string | null
          id?: string
          name?: string
          product_id?: string
          regular_price?: number
          sale_price?: number | null
          sort_order?: number
          stock_qty?: number | null
          stock_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          featured: boolean
          fulfillment_type: string
          gallery: Json
          id: string
          image_url: string | null
          name: string
          on_sale: boolean
          recommended: boolean
          regular_price: number | null
          sale_price: number | null
          sales_count: number
          short_description: string | null
          slug: string
          status: string
          stock_qty: number | null
          stock_status: string
          topup_game_code: string | null
          topup_provider: string | null
          type: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          featured?: boolean
          fulfillment_type?: string
          gallery?: Json
          id?: string
          image_url?: string | null
          name: string
          on_sale?: boolean
          recommended?: boolean
          regular_price?: number | null
          sale_price?: number | null
          sales_count?: number
          short_description?: string | null
          slug: string
          status?: string
          stock_qty?: number | null
          stock_status?: string
          topup_game_code?: string | null
          topup_provider?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          featured?: boolean
          fulfillment_type?: string
          gallery?: Json
          id?: string
          image_url?: string | null
          name?: string
          on_sale?: boolean
          recommended?: boolean
          regular_price?: number | null
          sale_price?: number | null
          sales_count?: number
          short_description?: string | null
          slug?: string
          status?: string
          stock_qty?: number | null
          stock_status?: string
          topup_game_code?: string | null
          topup_provider?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          wallet_balance: number
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
          wallet_balance?: number
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          wallet_balance?: number
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author: string
          content: string | null
          created_at: string
          id: string
          product_id: string | null
          rating: number
          source: string
          status: string
        }
        Insert: {
          author: string
          content?: string | null
          created_at?: string
          id?: string
          product_id?: string | null
          rating: number
          source?: string
          status?: string
        }
        Update: {
          author?: string
          content?: string | null
          created_at?: string
          id?: string
          product_id?: string | null
          rating?: number
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      site_pages: {
        Row: {
          content_html: string
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          content_html?: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          content_html?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      smm_orders: {
        Row: {
          category: string | null
          charge: string | null
          cost: number
          created_at: string
          currency: string
          id: string
          last_error: string | null
          link: string
          provider: string
          provider_order_id: number | null
          quantity: number
          remains: string | null
          service_id: number
          service_name: string
          start_count: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          charge?: string | null
          cost: number
          created_at?: string
          currency?: string
          id?: string
          last_error?: string | null
          link: string
          provider?: string
          provider_order_id?: number | null
          quantity: number
          remains?: string | null
          service_id: number
          service_name: string
          start_count?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          charge?: string | null
          cost?: number
          created_at?: string
          currency?: string
          id?: string
          last_error?: string | null
          link?: string
          provider?: string
          provider_order_id?: number | null
          quantity?: number
          remains?: string | null
          service_id?: number
          service_name?: string
          start_count?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_addresses: {
        Row: {
          address_line: string | null
          area: string | null
          city: string | null
          country: string
          created_at: string
          email: string | null
          first_name: string
          id: string
          is_default: boolean
          label: string | null
          last_name: string | null
          notes: string | null
          phone: string
          postal_code: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address_line?: string | null
          area?: string | null
          city?: string | null
          country?: string
          created_at?: string
          email?: string | null
          first_name: string
          id?: string
          is_default?: boolean
          label?: string | null
          last_name?: string | null
          notes?: string | null
          phone: string
          postal_code?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_line?: string | null
          area?: string | null
          city?: string | null
          country?: string
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          is_default?: boolean
          label?: string | null
          last_name?: string | null
          notes?: string | null
          phone?: string
          postal_code?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          admin_id: string | null
          amount: number
          balance_after: number
          created_at: string
          id: string
          order_id: string | null
          reason: string | null
          type: string
          user_id: string
        }
        Insert: {
          admin_id?: string | null
          amount: number
          balance_after: number
          created_at?: string
          id?: string
          order_id?: string | null
          reason?: string | null
          type: string
          user_id: string
        }
        Update: {
          admin_id?: string | null
          amount?: number
          balance_after?: number
          created_at?: string
          id?: string
          order_id?: string | null
          reason?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_order_number: { Args: never; Returns: string }
      list_staff: {
        Args: never
        Returns: {
          created_at: string
          email: string
          full_name: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      owner_grant_admin: { Args: { _email: string }; Returns: string }
      owner_revoke_admin: { Args: { _user_id: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "customer" | "owner"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "customer", "owner"],
    },
  },
} as const
