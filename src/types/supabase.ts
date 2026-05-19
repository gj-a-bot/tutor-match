/**
 * Supabase 数据库类型摘要（与 migrations 同步）
 * 完整生成可运行: npx supabase gen types typescript
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Enums: {
      chat_type: "support" | "order" | "system";
      manual_payment_status:
        | "none"
        | "match_confirmed"
        | "awaiting_payment"
        | "payment_submitted"
        | "payment_confirmed";
      parent_membership: "free" | "vip";
      order_status: "pending" | "in_progress" | "completed" | "cancelled" | "disputed";
      escrow_status: "pending" | "held" | "released" | "refunded";
      user_role: "parent" | "tutor" | "admin";
      teaching_mode: "online" | "offline" | "both";
    };
    Tables: {
      chats: {
        Row: {
          id: string;
          parent_id: string;
          tutor_id: string;
          chat_type: Database["public"]["Enums"]["chat_type"];
          support_conversation_id: string | null;
          order_id: string | null;
          last_message: string | null;
          last_message_at: string;
          created_at: string;
        };
        Insert: {
          parent_id: string;
          tutor_id: string;
          chat_type?: Database["public"]["Enums"]["chat_type"];
          support_conversation_id?: string | null;
          order_id?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["chats"]["Insert"]>;
      };
      support_conversations: {
        Row: {
          id: string;
          user_id: string;
          payment_status: Database["public"]["Enums"]["manual_payment_status"];
          match_amount: number | null;
          order_id: string | null;
          chat_id: string | null;
        };
      };
      orders: {
        Row: {
          id: string;
          parent_id: string;
          tutor_id: string;
          amount: number;
          platform_fee: number;
          tutor_income: number;
          status: Database["public"]["Enums"]["order_status"];
          escrow_status: Database["public"]["Enums"]["escrow_status"];
          payment_confirmed_at: string | null;
          settled_at: string | null;
        };
      };
    };
  };
};
