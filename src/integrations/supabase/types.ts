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
      analysis_usage: {
        Row: {
          expires_at: number
          id: string
          used: number
        }
        ComputedFields: never
        Insert: {
          expires_at: number
          id: string
          used?: number
        }
        Update: {
          expires_at?: number
          id?: string
          used?: number
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          description: string
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          description?: string
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      chat_conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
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
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
        }
        Relationships: []
      }
      cot_history: {
        Row: {
          change_long: number | null
          change_short: number | null
          created_at: string
          currency: string
          id: string
          long_positions: number
          net_position: number
          pct_long: number | null
          pct_short: number | null
          report_date: string
          short_positions: number
          source: string | null
        }
        ComputedFields: never
        Insert: {
          change_long?: number | null
          change_short?: number | null
          created_at?: string
          currency: string
          id?: string
          long_positions?: number
          net_position?: number
          pct_long?: number | null
          pct_short?: number | null
          report_date: string
          short_positions?: number
          source?: string | null
        }
        Update: {
          change_long?: number | null
          change_short?: number | null
          created_at?: string
          currency?: string
          id?: string
          long_positions?: number
          net_position?: number
          pct_long?: number | null
          pct_short?: number | null
          report_date?: string
          short_positions?: number
          source?: string | null
        }
        Relationships: []
      }
      indicator_downloads: {
        Row: {
          downloaded_at: string
          email: string
          id: string
          ip_address: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          downloaded_at?: string
          email: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
        }
        Update: {
          downloaded_at?: string
          email?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      journal_account_trades: {
        Row: {
          account_id: string
          broker_deal_id: string | null
          broker_position_id: string | null
          close_price: number
          close_reason: string | null
          close_time: string
          comment: string
          commission: number
          created_at: string
          direction: string
          id: string
          magic_number: string
          notes: string
          open_price: number
          open_time: string
          original_stop: number | null
          original_target: number | null
          plan_stop: number | null
          plan_target: number | null
          profit: number
          replay_ready: boolean
          scaled_in: boolean | null
          sl: number | null
          source: string | null
          swap: number
          symbol: string
          tags: string[]
          ticket: string
          tp: number | null
          updated_at: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          broker_deal_id?: string | null
          broker_position_id?: string | null
          close_price: number
          close_reason?: string | null
          close_time: string
          comment?: string
          commission?: number
          created_at?: string
          direction: string
          id?: string
          magic_number?: string
          notes?: string
          open_price: number
          open_time: string
          original_stop?: number | null
          original_target?: number | null
          plan_stop?: number | null
          plan_target?: number | null
          profit?: number
          replay_ready?: boolean
          scaled_in?: boolean | null
          sl?: number | null
          source?: string | null
          swap?: number
          symbol: string
          tags?: string[]
          ticket: string
          tp?: number | null
          updated_at?: string
          volume: number
        }
        Update: {
          account_id?: string
          broker_deal_id?: string | null
          broker_position_id?: string | null
          close_price?: number
          close_reason?: string | null
          close_time?: string
          comment?: string
          commission?: number
          created_at?: string
          direction?: string
          id?: string
          magic_number?: string
          notes?: string
          open_price?: number
          open_time?: string
          original_stop?: number | null
          original_target?: number | null
          plan_stop?: number | null
          plan_target?: number | null
          profit?: number
          replay_ready?: boolean
          scaled_in?: boolean | null
          sl?: number | null
          source?: string | null
          swap?: number
          symbol?: string
          tags?: string[]
          ticket?: string
          tp?: number | null
          updated_at?: string
          volume?: number
        }
        Relationships: [
          {
            foreignKeyName: "journal_account_trades_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "journal_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_accounts: {
        Row: {
          account_number: string
          api_key_hash: string
          broker_name: string
          broker_server: string | null
          broker_utc_offset_minutes: number | null
          created_at: string
          currency: string
          id: string
          last_sync_error: string | null
          last_sync_error_at: string | null
          last_synced_at: string | null
          nickname: string
          platform: string
          share_enabled: boolean
          share_token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_number: string
          api_key_hash: string
          broker_name: string
          broker_server?: string | null
          broker_utc_offset_minutes?: number | null
          created_at?: string
          currency: string
          id?: string
          last_sync_error?: string | null
          last_sync_error_at?: string | null
          last_synced_at?: string | null
          nickname: string
          platform: string
          share_enabled?: boolean
          share_token?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_number?: string
          api_key_hash?: string
          broker_name?: string
          broker_server?: string | null
          broker_utc_offset_minutes?: number | null
          created_at?: string
          currency?: string
          id?: string
          last_sync_error?: string | null
          last_sync_error_at?: string | null
          last_synced_at?: string | null
          nickname?: string
          platform?: string
          share_enabled?: boolean
          share_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      journal_balance_snapshots: {
        Row: {
          account_id: string
          balance: number
          created_at: string
          currency: string | null
          equity: number
          id: string
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          balance: number
          created_at?: string
          currency?: string | null
          equity: number
          id?: string
          synced_at?: string
        }
        Update: {
          account_id?: string
          balance?: number
          created_at?: string
          currency?: string | null
          equity?: number
          id?: string
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_balance_snapshots_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "journal_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_cash_operations: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          currency: string
          id: string
          occurred_at: string
          ticket: string
          type: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          currency: string
          id?: string
          occurred_at: string
          ticket: string
          type: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          occurred_at?: string
          ticket?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_cash_operations_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "journal_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_compounding_plans: {
        Row: {
          owner_id: string
          plan: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          owner_id: string
          plan: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          owner_id?: string
          plan?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_compounding_plans_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_trade_candles: {
        Row: {
          account_id: string
          after_count: number
          before_count: number
          candle_count: number
          candles: NonNullable<Json>
          complete: boolean
          created_at: string
          id: string
          kind: string
          timeframe: string
          trade_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          after_count?: number
          before_count?: number
          candle_count: number
          candles: NonNullable<Json>
          complete?: boolean
          created_at?: string
          id?: string
          kind: string
          timeframe: string
          trade_id: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          after_count?: number
          before_count?: number
          candle_count?: number
          candles?: NonNullable<Json>
          complete?: boolean
          created_at?: string
          id?: string
          kind?: string
          timeframe?: string
          trade_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_trade_candles_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "journal_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_trade_candles_trade_id_fkey"
            columns: ["trade_id"]
            isOneToOne: false
            referencedRelation: "journal_account_trades"
            referencedColumns: ["id"]
          },
        ]
      }
      news_sentiment_history: {
        Row: {
          articles: number
          bearish: number
          bullish: number
          created_at: string
          id: string
          neutral: number
          overall: string
          score: number
          snapshot_date: string
        }
        ComputedFields: never
        Insert: {
          articles?: number
          bearish?: number
          bullish?: number
          created_at?: string
          id?: string
          neutral?: number
          overall?: string
          score?: number
          snapshot_date?: string
        }
        Update: {
          articles?: number
          bearish?: number
          bullish?: number
          created_at?: string
          id?: string
          neutral?: number
          overall?: string
          score?: number
          snapshot_date?: string
        }
        Relationships: []
      }
      owner_audit_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_account_id: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_account_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_account_id?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          dashboard_widgets: Json | null
          email: string | null
          favorite_pairs: string[] | null
          full_name: string | null
          id: string
          notifications_enabled: boolean | null
          phone_number: string | null
          preferred_timeframe: string | null
          social_media_handles: Json | null
          trading_style: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dashboard_widgets?: Json | null
          email?: string | null
          favorite_pairs?: string[] | null
          full_name?: string | null
          id?: string
          notifications_enabled?: boolean | null
          phone_number?: string | null
          preferred_timeframe?: string | null
          social_media_handles?: Json | null
          trading_style?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dashboard_widgets?: Json | null
          email?: string | null
          favorite_pairs?: string[] | null
          full_name?: string | null
          id?: string
          notifications_enabled?: boolean | null
          phone_number?: string | null
          preferred_timeframe?: string | null
          social_media_handles?: Json | null
          trading_style?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trades: {
        Row: {
          archived: boolean
          created_at: string
          id: string
          image_key: string
          owner_id: string
          record: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          id?: string
          image_key: string
          owner_id: string
          record: NonNullable<Json>
        }
        Update: {
          archived?: boolean
          created_at?: string
          id?: string
          image_key?: string
          owner_id?: string
          record?: NonNullable<Json>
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
        ComputedFields: never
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_analysis_quota: {
        Args: { _per_day: number; _per_minute: number; _user_id: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      ingest_journal_account: {
        Args: {
          _account_id: string
          _balance: number
          _equity: number
          _synced_at: string
          _trades: Json
        }
        Returns: number
      }
      ingest_journal_candles: {
        Args: { _account_id: string; _sets: Json }
        Returns: number
      }
      ingest_journal_sync: {
        Args: {
          _account_id: string
          _balance: number
          _cash: Json
          _equity: number
          _meta: Json
          _synced_at: string
          _trades: Json
        }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "member"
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
      app_role: ["admin", "member"],
    },
  },
} as const
