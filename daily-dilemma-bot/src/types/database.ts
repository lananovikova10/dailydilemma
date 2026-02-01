/**
 * Database types for Supabase
 * Generated from your Supabase schema
 *
 * To generate this file, run:
 * npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts
 */

export interface Database {
  public: {
    Tables: {
      dilemmas: {
        Row: {
          id: number;
          option_a: string;
          option_b: string;
          category: string;
          difficulty: string;
          source: string;
          created_at: string;
          active_date: string | null;
        };
        Insert: {
          id?: number;
          option_a: string;
          option_b: string;
          category: string;
          difficulty: string;
          source: string;
          created_at?: string;
          active_date?: string | null;
        };
        Update: {
          id?: number;
          option_a?: string;
          option_b?: string;
          category?: string;
          difficulty?: string;
          source?: string;
          created_at?: string;
          active_date?: string | null;
        };
      };
      users: {
        Row: {
          id: number;
          telegram_id: number;
          username: string | null;
          first_name: string | null;
          last_name: string | null;
          language_code: string | null;
          created_at: string;
          last_active: string;
          streak: number;
          total_votes: number;
          notifications_enabled: boolean;
        };
        Insert: {
          id?: number;
          telegram_id: number;
          username?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          language_code?: string | null;
          created_at?: string;
          last_active?: string;
          streak?: number;
          total_votes?: number;
          notifications_enabled?: boolean;
        };
        Update: {
          id?: number;
          telegram_id?: number;
          username?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          language_code?: string | null;
          created_at?: string;
          last_active?: string;
          streak?: number;
          total_votes?: number;
          notifications_enabled?: boolean;
        };
      };
      votes: {
        Row: {
          id: number;
          user_id: number;
          dilemma_id: number;
          choice: 'a' | 'b';
          voted_at: string;
        };
        Insert: {
          id?: number;
          user_id: number;
          dilemma_id: number;
          choice: 'a' | 'b';
          voted_at?: string;
        };
        Update: {
          id?: number;
          user_id?: number;
          dilemma_id?: number;
          choice?: 'a' | 'b';
          voted_at?: string;
        };
      };
    };
  };
}
