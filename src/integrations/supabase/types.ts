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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean
          name: string
          trigger_type: string
          trigger_value: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          trigger_type: string
          trigger_value?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          trigger_type?: string
          trigger_value?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      admin_action_logs: {
        Row: {
          action_type: string
          created_at: string
          description: string
          id: string
          metadata: Json | null
          target_user_id: string | null
          target_user_name: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          description: string
          id?: string
          metadata?: Json | null
          target_user_id?: string | null
          target_user_name?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string
          id?: string
          metadata?: Json | null
          target_user_id?: string | null
          target_user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_action_logs_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      bookings: {
        Row: {
          booking_date: string
          booking_time: string
          cancelled_at: string | null
          cancelled_by: string | null
          client_contact: string
          client_name: string
          coupon_id: string | null
          created_at: string | null
          discount_amount: number | null
          id: string
          is_cancelled: boolean | null
          loyalty_credited: boolean | null
          loyalty_credited_by: string | null
          original_price: number | null
          playlist_url: string | null
          service_ids: Json | null
          services: NonNullable<Json>
          total_price: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          booking_date: string
          booking_time: string
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_contact: string
          client_name: string
          coupon_id?: string | null
          created_at?: string | null
          discount_amount?: number | null
          id?: string
          is_cancelled?: boolean | null
          loyalty_credited?: boolean | null
          loyalty_credited_by?: string | null
          original_price?: number | null
          playlist_url?: string | null
          service_ids?: Json | null
          services?: NonNullable<Json>
          total_price?: number
          user_id?: string | null
        }
        Update: {
          booking_date?: string
          booking_time?: string
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_contact?: string
          client_name?: string
          coupon_id?: string | null
          created_at?: string | null
          discount_amount?: number | null
          id?: string
          is_cancelled?: boolean | null
          loyalty_credited?: boolean | null
          loyalty_credited_by?: string | null
          original_price?: number | null
          playlist_url?: string | null
          service_ids?: Json | null
          services?: NonNullable<Json>
          total_price?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_hours: {
        Row: {
          created_at: string | null
          day_of_week: number
          id: string
          is_24h: boolean
          is_closed: boolean
          time_ranges: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          day_of_week: number
          id?: string
          is_24h?: boolean
          is_closed?: boolean
          time_ranges?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          day_of_week?: number
          id?: string
          is_24h?: boolean
          is_closed?: boolean
          time_ranges?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: []
      }
      chat_conversations: {
        Row: {
          created_at: string
          id: string
          is_archived: boolean
          last_message_at: string
          unread_by_admin: boolean
          unread_by_user: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_archived?: boolean
          last_message_at?: string
          unread_by_admin?: boolean
          unread_by_user?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_archived?: boolean
          last_message_at?: string
          unread_by_admin?: boolean
          unread_by_user?: boolean
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          is_read: boolean
          message: string
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          sender_type: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_uses: {
        Row: {
          booking_id: string | null
          coupon_id: string
          discount_applied: number
          id: string
          used_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          coupon_id: string
          discount_applied?: number
          id?: string
          used_at?: string
          user_id?: string | null
        }
        Update: {
          booking_id?: string | null
          coupon_id?: string
          discount_applied?: number
          id?: string
          used_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupon_uses_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_uses_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_uses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          current_uses: number
          description: string | null
          discount_type: string
          discount_value: number
          end_date: string | null
          id: string
          is_active: boolean
          max_uses: number | null
          min_purchase: number | null
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          current_uses?: number
          description?: string | null
          discount_type?: string
          discount_value?: number
          end_date?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          min_purchase?: number | null
          start_date?: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          current_uses?: number
          description?: string | null
          discount_type?: string
          discount_value?: number
          end_date?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          min_purchase?: number | null
          start_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      giveaway_participants: {
        Row: {
          created_at: string
          giveaway_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          giveaway_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          giveaway_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "giveaway_participants_giveaway_id_fkey"
            columns: ["giveaway_id"]
            isOneToOne: false
            referencedRelation: "giveaways"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giveaway_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      giveaways: {
        Row: {
          created_at: string
          description: string | null
          end_date: string
          excluded_user_ids: string[] | null
          id: string
          instagram_url: string | null
          is_finished: boolean
          prize: string
          requirements: string | null
          start_date: string
          title: string
          updated_at: string
          winner_id: string | null
          winner_name: string | null
          winner_username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_date: string
          excluded_user_ids?: string[] | null
          id?: string
          instagram_url?: string | null
          is_finished?: boolean
          prize: string
          requirements?: string | null
          start_date: string
          title: string
          updated_at?: string
          winner_id?: string | null
          winner_name?: string | null
          winner_username?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string
          excluded_user_ids?: string[] | null
          id?: string
          instagram_url?: string | null
          is_finished?: boolean
          prize?: string
          requirements?: string | null
          start_date?: string
          title?: string
          updated_at?: string
          winner_id?: string | null
          winner_name?: string | null
          winner_username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "giveaways_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      golden_access: {
        Row: {
          attempts: number
          created_at: string
          draft_allowed: boolean
          updated_at: string
          user_id: string
          window_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          draft_allowed?: boolean
          updated_at?: string
          user_id: string
          window_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          draft_allowed?: boolean
          updated_at?: string
          user_id?: string
          window_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "golden_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      golden_campaign: {
        Row: {
          created_at: string
          id: string
          instagram: NonNullable<Json>
          media: NonNullable<Json>
          release_days: number[]
          starts_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          instagram?: NonNullable<Json>
          media?: NonNullable<Json>
          release_days?: number[]
          starts_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          instagram?: NonNullable<Json>
          media?: NonNullable<Json>
          release_days?: number[]
          starts_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      golden_chapters: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          created_at?: string
          id: number
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      golden_progress: {
        Row: {
          completed_at: string | null
          connections: NonNullable<Json>
          created_at: string
          notes: string
          solved: string[]
          updated_at: string
          user_id: string
          visited_at: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          connections?: NonNullable<Json>
          created_at?: string
          notes?: string
          solved?: string[]
          updated_at?: string
          user_id: string
          visited_at?: string | null
        }
        Update: {
          completed_at?: string | null
          connections?: NonNullable<Json>
          created_at?: string
          notes?: string
          solved?: string[]
          updated_at?: string
          user_id?: string
          visited_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "golden_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      golden_visits: {
        Row: {
          code_hash: string
          consumed_at: string | null
          consumed_by: string | null
          created_at: string
          id: string
          issued_by: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          consumed_at?: string | null
          consumed_by?: string | null
          created_at?: string
          id?: string
          issued_by: string
          updated_at?: string
        }
        Update: {
          code_hash?: string
          consumed_at?: string | null
          consumed_by?: string | null
          created_at?: string
          id?: string
          issued_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "golden_visits_consumed_by_fkey"
            columns: ["consumed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      home_stories: {
        Row: {
          created_at: string
          crop: NonNullable<Json>
          expires_at: string | null
          filter: string
          id: string
          link_label: string | null
          link_url: string | null
          media_type: string
          media_url: string
          overlays: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop?: NonNullable<Json>
          expires_at?: string | null
          filter?: string
          id?: string
          link_label?: string | null
          link_url?: string | null
          media_type?: string
          media_url: string
          overlays?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          crop?: NonNullable<Json>
          expires_at?: string | null
          filter?: string
          id?: string
          link_label?: string | null
          link_url?: string | null
          media_type?: string
          media_url?: string
          overlays?: NonNullable<Json>
        }
        Relationships: []
      }
      loyalty_rewards: {
        Row: {
          completed_bookings: number
          created_at: string | null
          free_cuts_available: number
          id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_bookings?: number
          created_at?: string | null
          free_cuts_available?: number
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_bookings?: number
          created_at?: string | null
          free_cuts_available?: number
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_rewards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      marquee_items: {
        Row: {
          color: string
          created_at: string
          id: string
          is_active: boolean
          sort_order: number
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          text: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          text?: string
          updated_at?: string
        }
        Relationships: []
      }
      membership_history: {
        Row: {
          action: string
          admin_note: string | null
          created_at: string
          details: string | null
          id: string
          membership_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_note?: string | null
          created_at?: string
          details?: string | null
          id?: string
          membership_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          admin_note?: string | null
          created_at?: string
          details?: string | null
          id?: string
          membership_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_history_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membership_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_surveys: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          membership_id: string | null
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          membership_id?: string | null
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          membership_id?: string | null
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_surveys_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membership_surveys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          benefits: NonNullable<Json>
          created_at: string
          description: string | null
          emoji: string | null
          free_product_period_months: number
          free_products_per_period: number
          free_services_per_month: number
          id: string
          image_consulting: boolean
          includes_beard_count: number
          is_active: boolean
          is_coming_soon: boolean
          name: string
          price: number
          product_discount_percent: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          benefits?: NonNullable<Json>
          created_at?: string
          description?: string | null
          emoji?: string | null
          free_product_period_months?: number
          free_products_per_period?: number
          free_services_per_month?: number
          id?: string
          image_consulting?: boolean
          includes_beard_count?: number
          is_active?: boolean
          is_coming_soon?: boolean
          name: string
          price: number
          product_discount_percent?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          benefits?: NonNullable<Json>
          created_at?: string
          description?: string | null
          emoji?: string | null
          free_product_period_months?: number
          free_products_per_period?: number
          free_services_per_month?: number
          id?: string
          image_consulting?: boolean
          includes_beard_count?: number
          is_active?: boolean
          is_coming_soon?: boolean
          name?: string
          price?: number
          product_discount_percent?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      notification_history: {
        Row: {
          body: string
          created_at: string
          error_details: string | null
          id: string
          metadata: Json | null
          notification_type: string
          sent_count: number | null
          status: string
          title: string
          total_subscriptions: number | null
          user_id: string | null
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          error_details?: string | null
          id?: string
          metadata?: Json | null
          notification_type: string
          sent_count?: number | null
          status?: string
          title: string
          total_subscriptions?: number | null
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          error_details?: string | null
          id?: string
          metadata?: Json | null
          notification_type?: string
          sent_count?: number | null
          status?: string
          title?: string
          total_subscriptions?: number | null
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          booking_confirmations: boolean
          booking_reminders: boolean
          chat_messages: boolean
          created_at: string
          giveaways: boolean
          id: string
          promotions: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booking_confirmations?: boolean
          booking_reminders?: boolean
          chat_messages?: boolean
          created_at?: string
          giveaways?: boolean
          id?: string
          promotions?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_confirmations?: boolean
          booking_reminders?: boolean
          chat_messages?: boolean
          created_at?: string
          giveaways?: boolean
          id?: string
          promotions?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      optional_addons: {
        Row: {
          coming_soon: boolean
          created_at: string
          id: string
          name: string
          price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coming_soon?: boolean
          created_at?: string
          id?: string
          name: string
          price?: number
          updated_at?: string
        }
        Update: {
          coming_soon?: boolean
          created_at?: string
          id?: string
          name?: string
          price?: number
          updated_at?: string
        }
        Relationships: []
      }
      password_reset_requests: {
        Row: {
          contact_value: string | null
          created_at: string
          id: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          contact_value?: string | null
          created_at?: string
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id?: string | null
          username?: string | null
        }
        Update: {
          contact_value?: string | null
          created_at?: string
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "password_reset_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          ban_reason: string | null
          banned_at: string | null
          birthday: string | null
          contact_method: string
          contact_value: string
          created_at: string | null
          full_name: string
          id: string
          is_banned: boolean | null
          is_restricted: boolean | null
          last_seen_at: string | null
          loyalty_token: string | null
          profile_complete: boolean | null
          pwa_installed_at: string | null
          restricted_at: string | null
          restriction_ends_at: string | null
          temp_password: string | null
          temp_password_active: boolean | null
          temp_password_created_at: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          ban_reason?: string | null
          banned_at?: string | null
          birthday?: string | null
          contact_method: string
          contact_value: string
          created_at?: string | null
          full_name: string
          id: string
          is_banned?: boolean | null
          is_restricted?: boolean | null
          last_seen_at?: string | null
          loyalty_token?: string | null
          profile_complete?: boolean | null
          pwa_installed_at?: string | null
          restricted_at?: string | null
          restriction_ends_at?: string | null
          temp_password?: string | null
          temp_password_active?: boolean | null
          temp_password_created_at?: string | null
          username: string
        }
        Update: {
          avatar_url?: string | null
          ban_reason?: string | null
          banned_at?: string | null
          birthday?: string | null
          contact_method?: string
          contact_value?: string
          created_at?: string | null
          full_name?: string
          id?: string
          is_banned?: boolean | null
          is_restricted?: boolean | null
          last_seen_at?: string | null
          loyalty_token?: string | null
          profile_complete?: boolean | null
          pwa_installed_at?: string | null
          restricted_at?: string | null
          restriction_ends_at?: string | null
          temp_password?: string | null
          temp_password_active?: boolean | null
          temp_password_created_at?: string | null
          username?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          booking_id: string
          comment: string | null
          created_at: string | null
          id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          comment?: string | null
          created_at?: string | null
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          booking_id?: string
          comment?: string | null
          created_at?: string | null
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ratings_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          coming_soon: boolean
          created_at: string | null
          custom_extras: Json | null
          description: string | null
          id: string
          included_service_ids: string[] | null
          name: string
          price: number
          service_type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          coming_soon?: boolean
          created_at?: string | null
          custom_extras?: Json | null
          description?: string | null
          id?: string
          included_service_ids?: string[] | null
          name: string
          price: number
          service_type: string
          updated_at?: string | null
        }
        Update: {
          coming_soon?: boolean
          created_at?: string | null
          custom_extras?: Json | null
          description?: string | null
          id?: string
          included_service_ids?: string[] | null
          name?: string
          price?: number
          service_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      special_hours: {
        Row: {
          created_at: string
          date: string
          id: string
          is_closed: boolean
          note: string | null
          time_ranges: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          is_closed?: boolean
          note?: string | null
          time_ranges?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          is_closed?: boolean
          note?: string | null
          time_ranges?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          awarded_at: string
          awarded_by: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          awarded_at?: string
          awarded_by?: string | null
          id?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          awarded_at?: string
          awarded_by?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_memberships: {
        Row: {
          admin_notes: string | null
          beard_services_remaining: number
          created_at: string
          end_date: string
          free_services_remaining: number
          id: string
          is_paused: boolean
          membership_id: string
          pause_end_date: string | null
          paused_at: string | null
          payment_status: string
          pending_membership_id: string | null
          renewed_at: string | null
          start_date: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          beard_services_remaining?: number
          created_at?: string
          end_date: string
          free_services_remaining?: number
          id?: string
          is_paused?: boolean
          membership_id: string
          pause_end_date?: string | null
          paused_at?: string | null
          payment_status?: string
          pending_membership_id?: string | null
          renewed_at?: string | null
          start_date: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          beard_services_remaining?: number
          created_at?: string
          end_date?: string
          free_services_remaining?: number
          id?: string
          is_paused?: boolean
          membership_id?: string
          pause_end_date?: string | null
          paused_at?: string | null
          payment_status?: string
          pending_membership_id?: string | null
          renewed_at?: string | null
          start_date?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_memberships_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_memberships_pending_membership_id_fkey"
            columns: ["pending_membership_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      booked_slots: {
        Args: { p_from: string; p_to: string }
        Returns: {
          booking_date: string
          booking_time: string
        }[]
      }
      contact_taken: {
        Args: { p_contact: string; p_exclude?: string }
        Returns: boolean
      }
      golden_action_internal: {
        Args: { op: string; payload?: Json }
        Returns: Json
      }
      golden_service_action: {
        Args: { actor: string; op: string; payload?: Json }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      login_lookup: {
        Args: { p_username: string }
        Returns: {
          ban_reason: string
          contact_method: string
          contact_value: string
          id: string
          is_banned: boolean
        }[]
      }
      member_ranking: { Args: Record<PropertyKey, never>; Returns: Json }
      my_notifications: {
        Args: { p_limit?: number }
        Returns: {
          body: string
          created_at: string
          id: string
          notification_type: string
          title: string
        }[]
      }
      public_giveaways: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          end_date: string
          has_winner: boolean
          id: string
          instagram_url: string
          is_finished: boolean
          joined: boolean
          participants: number
          prize: string
          requirements: string
          start_date: string
          title: string
          winner_username: string
        }[]
      }
      public_review: {
        Args: { p_review_id: string }
        Returns: {
          comment: string
          id: string
          rating: number
          username: string
        }[]
      }
      public_reviews: {
        Args: { p_commented?: boolean; p_limit?: number; p_newest?: boolean }
        Returns: {
          comment: string
          created_at: string
          id: string
          rating: number
          services: string[]
          total: number
          username: string
        }[]
      }
      redeem_free_cut: { Args: Record<PropertyKey, never>; Returns: boolean }
      request_password_reset: {
        Args: { p_identifier: string }
        Returns: undefined
      }
      review_author_names: {
        Args: { p_review_ids: string[] }
        Returns: {
          review_id: string
          username: string
        }[]
      }
      tv_snapshot: { Args: { p_today: string }; Returns: Json }
      username_taken: {
        Args: { p_exclude?: string; p_username: string }
        Returns: boolean
      }
      validate_coupon: {
        Args: { p_code: string; p_total?: number; p_user_id?: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
