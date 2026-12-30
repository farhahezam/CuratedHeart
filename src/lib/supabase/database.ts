import type { Layout } from "../imports/headers";
type Table<Row, Insert = never, Update = never> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};
type Base = { id: string; created_at: string };
type Scoped = Base & { workspace_id: string };
type RoundRow = Scoped & { round_id: string };
export type Database = {
  public: {
    Tables: {
      import_layouts: Table<
        Scoped & Layout & { created_by: string; updated_at: string }
      >;
      import_batches: Table<
        RoundRow & { actor_id: string; counts: Record<string, number> }
      >;
      questionnaire_fields: Table<
        RoundRow & {
          batch_id: string;
          position: number;
          heading: string;
          field_key: string | null;
        }
      >;
      respondents: Table<
        RoundRow & {
          batch_id: string;
          handle: string | null;
          nickname: string | null;
          location: string | null;
          location_raw: string | null;
          current_age: number | null;
          age_2027: number | null;
          reference_year: number;
          adult: boolean;
          consent: boolean;
          reviewed: boolean;
          state: string;
          last_unmatched: string | null;
        }
      >;
      respondent_answers: Table<
        RoundRow & {
          person: string;
          original: Record<string, string>;
          answers: Record<string, string>;
        }
      >;
      matching_preferences: Table<
        RoundRow & { person: string; normalized: unknown }
      >;
      matching_criteria: Table<RoundRow & { name: string; settings: unknown }>;
      matching_runs: Table<
        RoundRow & {
          actor_id: string;
          settings: unknown;
          version: string;
          status: string;
          started_at: string | null;
          completed_at: string | null;
          pool_mode: string;
          eligible_count: number | null;
          excluded_count: number | null;
          pair_count: number | null;
          unmatched_count: number | null;
          combinations: number | null;
          stats: unknown;
          source_revision: number | null;
        }
      >;
      matches: Table<
        RoundRow & {
          run_id: string;
          a: string;
          b: string;
          status: string;
          notes: string | null;
        }
      >;
      active_assignments: Table<RoundRow & { pair: string; person: string }>;
      match_score_details: Table<RoundRow & { pair: string; detail: unknown }>;
      consent_records: Table<
        RoundRow & {
          pair: string;
          person: string;
          permission: string | null;
          delivery: string | null;
        }
      >;
      profiles: Table<
        Base & {
          username: string;
          display_name: string;
          must_change_password: boolean;
          enabled: boolean;
          sessions_after: string;
        }
      >;
      workspaces: Table<Base & { slug: string }>;
      workspace_members: Table<{
        workspace_id: string;
        user_id: string;
        role: "admin" | "owner";
        created_at: string;
      }>;
      matchmaking_rounds: Table<
        Scoped & {
          name: string;
          status: string;
          revision: number;
          retention_days: number | null;
          created_by: string;
          updated_at: string;
        },
        { workspace_id: string; name: string },
        { name?: string; status?: string }
      >;
      audit_logs: Table<
        Scoped & { actor_id: string | null; action: string; record_id: string }
      >;
    };
    Views: Record<never, never>;
    Functions: {
      save_import_layout: {
        Args: {
          space: string;
          title: string;
          edition: string;
          headings: string[];
          fields: string[];
          positions: number[];
          preferred: boolean;
        };
        Returns: undefined;
      };
      studio_totals: {
        Args: Record<never, never>;
        Returns: {
          round_id: string;
          total: number;
          eligible: number;
          suggested: number;
          approved: number;
          paired: number;
        }[];
      };
      studio_read: { Args: { target: string }; Returns: unknown };
      matching_stage: {
        Args: {
          target: string;
          expected: number;
          stage: string;
          job: string | null;
          options: unknown;
        };
        Returns: string;
      };
      studio_write: {
        Args: {
          target: string;
          expected: number;
          operation: string;
          payload: unknown;
        };
        Returns: { added?: number; updated?: number; skipped?: number };
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
