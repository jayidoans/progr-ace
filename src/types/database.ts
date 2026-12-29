export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      coach_athletes: {
        Row: { coach_id: string; athlete_id: string; created_at: string }
        Insert: { coach_id: string; athlete_id: string; created_at?: string }
        Update: { coach_id?: string; athlete_id?: string; created_at?: string }
        Relationships: []
      }
      activities: {
        Row: {
          athlete_id: string
          average_hr_bpm: number | null
          created_at: string
          distance_m: number | null
          duration_sec: number | null
          elevation_gain_m: number | null
          external_activity_id: string | null
          id: string
          max_hr_bpm: number | null
          name: string
          notes: string | null
          raw_data: Json | null
          rpe: number | null
          source: string
          sport_type: string
          started_at: string
          strava_fetched_at: string | null
          strava_redacted_at: string | null
          strava_reference_id: string | null
          updated_at: string
        }
        Insert: {
          athlete_id: string
          average_hr_bpm?: number | null
          created_at?: string
          distance_m?: number | null
          duration_sec?: number | null
          elevation_gain_m?: number | null
          external_activity_id?: string | null
          id?: string
          max_hr_bpm?: number | null
          name: string
          notes?: string | null
          raw_data?: Json | null
          rpe?: number | null
          source?: string
          sport_type: string
          started_at: string
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          average_hr_bpm?: number | null
          created_at?: string
          distance_m?: number | null
          duration_sec?: number | null
          elevation_gain_m?: number | null
          external_activity_id?: string | null
          id?: string
          max_hr_bpm?: number | null
          name?: string
          notes?: string | null
          raw_data?: Json | null
          rpe?: number | null
          source?: string
          sport_type?: string
          started_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_race_goals: {
        Row: {
          athlete_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          notes: string | null
          race_id: string
          status: string
          target_finish_time_sec: number | null
          updated_at: string
        }
        Insert: {
          athlete_id: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          race_id: string
          status?: string
          target_finish_time_sec: number | null
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          race_id?: string
          status?: string
          target_finish_time_sec?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_race_goals_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "athlete_race_goals_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "athlete_race_goals_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          id: string
          recipient_user_id: string
          type: "CLAIM_SUBMITTED" | "CLAIM_REVIEWED" | "PROGRAM_CANCELLATION_REQUESTED" | "PROGRAM_CANCELLATION_DECIDED" | "PROGRAM_PUBLISHED" | "WEEKLY_PLAN_PUBLISHED"
          event_key: string
          title: string
          body: string
          target_path: string | null
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          recipient_user_id: string
          type: "CLAIM_SUBMITTED" | "CLAIM_REVIEWED" | "PROGRAM_CANCELLATION_REQUESTED" | "PROGRAM_CANCELLATION_DECIDED" | "PROGRAM_PUBLISHED" | "WEEKLY_PLAN_PUBLISHED"
          event_key: string
          title: string
          body: string
          target_path?: string | null
          read_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          recipient_user_id?: string
          type?: "CLAIM_SUBMITTED" | "CLAIM_REVIEWED" | "PROGRAM_CANCELLATION_REQUESTED" | "PROGRAM_CANCELLATION_DECIDED" | "PROGRAM_PUBLISHED" | "WEEKLY_PLAN_PUBLISHED"
          event_key?: string
          title?: string
          body?: string
          target_path?: string | null
          read_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      research_survey_responses: {
        Row: { id: string; participant_user_id: string; participant_roles: string[]; survey_version: string; sus01: number; sus02: number; sus03: number; sus04: number; sus05: number; sus06: number; sus07: number; sus08: number; sus09: number; sus10: number; tm01: number; tm02: number; tm03: number; ev01: number; ev02: number; ev03: number; ac01: number; ac02: number; ac03: number; sus_score: number; tm_mean: number; ev_mean: number; ac_mean: number; consent_given: boolean; consent_version: string; submitted_at: string }
        Insert: { id?: string; participant_user_id: string; participant_roles?: string[]; survey_version?: string; sus01: number; sus02: number; sus03: number; sus04: number; sus05: number; sus06: number; sus07: number; sus08: number; sus09: number; sus10: number; tm01: number; tm02: number; tm03: number; ev01: number; ev02: number; ev03: number; ac01: number; ac02: number; ac03: number; sus_score: number; tm_mean: number; ev_mean: number; ac_mean: number; consent_given: boolean; consent_version: string; submitted_at?: string }
        Update: { id?: string; participant_user_id?: string; participant_roles?: string[]; survey_version?: string; sus01?: number; sus02?: number; sus03?: number; sus04?: number; sus05?: number; sus06?: number; sus07?: number; sus08?: number; sus09?: number; sus10?: number; tm01?: number; tm02?: number; tm03?: number; ev01?: number; ev02?: number; ev03?: number; ac01?: number; ac02?: number; ac03?: number; sus_score?: number; tm_mean?: number; ev_mean?: number; ac_mean?: number; consent_given?: boolean; consent_version?: string; submitted_at?: string }
        Relationships: [{ foreignKeyName: "research_survey_responses_participant_user_id_fkey"; columns: ["participant_user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }]
      }
      research_survey_campaigns: {
        Row: { survey_version: string; is_open: boolean; closes_at: string | null; opening_id: string; opened_at: string | null; opened_by: string | null; updated_at: string }
        Insert: { survey_version: string; is_open?: boolean; closes_at?: string | null; opening_id?: string; opened_at?: string | null; opened_by?: string | null; updated_at?: string }
        Update: { survey_version?: string; is_open?: boolean; closes_at?: string | null; opening_id?: string; opened_at?: string | null; opened_by?: string | null; updated_at?: string }
        Relationships: [{ foreignKeyName: "research_survey_campaigns_opened_by_fkey"; columns: ["opened_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }]
      }
      push_subscriptions: {
        Row: { id: string; user_id: string; endpoint: string; p256dh: string; auth_secret: string; revoked_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; endpoint: string; p256dh: string; auth_secret: string; revoked_at?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; endpoint?: string; p256dh?: string; auth_secret?: string; revoked_at?: string | null; created_at?: string; updated_at?: string }
        Relationships: [{ foreignKeyName: "push_subscriptions_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }]
      }
      push_deliveries: {
        Row: { id: string; notification_id: string; subscription_id: string; status: string; attempts: number; next_attempt_at: string; last_http_status: number | null; created_at: string; updated_at: string }
        Insert: { id?: string; notification_id: string; subscription_id: string; status?: string; attempts?: number; next_attempt_at?: string; last_http_status?: number | null; created_at?: string; updated_at?: string }
        Update: { id?: string; notification_id?: string; subscription_id?: string; status?: string; attempts?: number; next_attempt_at?: string; last_http_status?: number | null; created_at?: string; updated_at?: string }
        Relationships: [
          { foreignKeyName: "push_deliveries_notification_id_fkey"; columns: ["notification_id"]; isOneToOne: false; referencedRelation: "notifications"; referencedColumns: ["id"] },
          { foreignKeyName: "push_deliveries_subscription_id_fkey"; columns: ["subscription_id"]; isOneToOne: false; referencedRelation: "push_subscriptions"; referencedColumns: ["id"] },
        ]
      }
      race_results: {
        Row: {
          athlete_race_goal_id: string
          created_at: string
          finish_time_sec: number | null
          id: string
          notes: string | null
          recorded_by: string
          result_source: string
          status: string
          updated_at: string
        }
        Insert: {
          athlete_race_goal_id: string
          created_at?: string
          finish_time_sec?: number | null
          id?: string
          notes?: string | null
          recorded_by: string
          result_source?: string
          status: string
          updated_at?: string
        }
        Update: {
          athlete_race_goal_id?: string
          created_at?: string
          finish_time_sec?: number | null
          id?: string
          notes?: string | null
          recorded_by?: string
          result_source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "race_results_athlete_race_goal_id_fkey"
            columns: ["athlete_race_goal_id"]
            isOneToOne: true
            referencedRelation: "athlete_race_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_results_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      claim_activities: {
        Row: {
          activity_id: string
          claim_id: string
          created_at: string
          id: string
        }
        Insert: {
          activity_id: string
          claim_id: string
          created_at?: string
          id?: string
        }
        Update: {
          activity_id?: string
          claim_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "claim_activities_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_activities_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "training_claims"
            referencedColumns: ["id"]
          },
        ]
      }
      training_activity_comments: {
        Row: {
          claim_activity_id: string
          coach_comment: string
          created_at: string
          id: string
          reviewed_by: string
          updated_at: string
        }
        Insert: {
          claim_activity_id: string
          coach_comment: string
          created_at?: string
          id?: string
          reviewed_by: string
          updated_at?: string
        }
        Update: {
          claim_activity_id?: string
          coach_comment?: string
          created_at?: string
          id?: string
          reviewed_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_activity_comments_claim_activity_id_fkey"
            columns: ["claim_activity_id"]
            isOneToOne: true
            referencedRelation: "claim_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_activity_comments_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      claim_validations: {
        Row: {
          automatic_result: string
          claim_id: string
          created_at: string
          evaluated_at: string
          evaluation_source: string
          id: string
          result: string
          reviewed_at: string | null
          reviewer_id: string | null
          reviewer_note: string | null
          updated_at: string
        }
        Insert: {
          automatic_result: string
          claim_id: string
          created_at?: string
          evaluated_at?: string
          evaluation_source?: string
          id?: string
          result: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_note?: string | null
          updated_at?: string
        }
        Update: {
          automatic_result?: string
          claim_id?: string
          created_at?: string
          evaluated_at?: string
          evaluation_source?: string
          id?: string
          result?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "claim_validations_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: true
            referencedRelation: "training_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_validations_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_components: {
        Row: {
          component_type: string
          created_at: string
          distance_per_rep_m: number | null
          id: string
          instruction: string | null
          prescription_id: string
          recovery_duration_sec: number | null
          repetitions: number | null
          sequence_order: number
          target_distance_m: number | null
          target_duration_sec: number | null
          target_pace_max_sec_per_km: number | null
          target_pace_min_sec_per_km: number | null
          updated_at: string
        }
        Insert: {
          component_type: string
          created_at?: string
          distance_per_rep_m?: number | null
          id?: string
          instruction?: string | null
          prescription_id: string
          recovery_duration_sec?: number | null
          repetitions?: number | null
          sequence_order: number
          target_distance_m?: number | null
          target_duration_sec?: number | null
          target_pace_max_sec_per_km?: number | null
          target_pace_min_sec_per_km?: number | null
          updated_at?: string
        }
        Update: {
          component_type?: string
          created_at?: string
          distance_per_rep_m?: number | null
          id?: string
          instruction?: string | null
          prescription_id?: string
          recovery_duration_sec?: number | null
          repetitions?: number | null
          sequence_order?: number
          target_distance_m?: number | null
          target_duration_sec?: number | null
          target_pace_max_sec_per_km?: number | null
          target_pace_min_sec_per_km?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_components_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "training_prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          must_change_password: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          must_change_password?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          must_change_password?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      races: {
        Row: {
          created_at: string
          created_by: string | null
          distance_m: number
          event_date: string
          id: string
          is_personal: boolean
          location: string | null
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          distance_m: number
          event_date: string
          id?: string
          location?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          distance_m?: number
          event_date?: string
          id?: string
          location?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "races_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          description: string | null
          id: number
          name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: number
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: number
          name?: string
        }
        Relationships: []
      }
      strava_connections: {
        Row: {
          access_token_ciphertext: string
          access_token_expires_at: string
          access_token_iv: string
          activity_sync_attempt_count: number
          activity_sync_cursor_at: string | null
          activity_sync_hour_started_at: string | null
          activity_sync_status: string
          athlete_id: string
          connected_at: string
          connection_status: string
          granted_scopes: string[]
          id: string
          last_successful_sync_at: string | null
          last_sync_attempt_at: string | null
          last_sync_error_code: string | null
          refresh_lock_token: string | null
          refresh_locked_until: string | null
          refresh_token_ciphertext: string
          refresh_token_iv: string
          strava_athlete_id: number
          strava_display_name: string | null
          sync_lock_token: string | null
          sync_locked_until: string | null
          token_version: number
          updated_at: string
        }
        Insert: {
          access_token_ciphertext: string
          access_token_expires_at: string
          access_token_iv: string
          activity_sync_attempt_count?: number
          activity_sync_cursor_at?: string | null
          activity_sync_hour_started_at?: string | null
          activity_sync_status?: string
          athlete_id: string
          connected_at?: string
          connection_status: string
          granted_scopes: string[]
          id?: string
          last_successful_sync_at?: string | null
          last_sync_attempt_at?: string | null
          last_sync_error_code?: string | null
          refresh_lock_token?: string | null
          refresh_locked_until?: string | null
          refresh_token_ciphertext: string
          refresh_token_iv: string
          strava_athlete_id: number
          strava_display_name?: string | null
          sync_lock_token?: string | null
          sync_locked_until?: string | null
          token_version?: number
          updated_at?: string
        }
        Update: {
          access_token_ciphertext?: string
          access_token_expires_at?: string
          access_token_iv?: string
          activity_sync_attempt_count?: number
          activity_sync_cursor_at?: string | null
          activity_sync_hour_started_at?: string | null
          activity_sync_status?: string
          athlete_id?: string
          connected_at?: string
          connection_status?: string
          granted_scopes?: string[]
          id?: string
          last_successful_sync_at?: string | null
          last_sync_attempt_at?: string | null
          last_sync_error_code?: string | null
          refresh_lock_token?: string | null
          refresh_locked_until?: string | null
          refresh_token_ciphertext?: string
          refresh_token_iv?: string
          strava_athlete_id?: number
          strava_display_name?: string | null
          sync_lock_token?: string | null
          sync_locked_until?: string | null
          token_version?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "strava_connections_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      strava_consents: {
        Row: { athlete_id: string; version: string; consented_at: string }
        Insert: { athlete_id: string; version: string; consented_at?: string }
        Update: { version?: string; consented_at?: string }
        Relationships: []
      }
      strava_deletion_log: {
        Row: { id: string; athlete_id: string; reason: string; removed_count: number; completed_at: string }
        Insert: { id?: string; athlete_id: string; reason: string; removed_count: number; completed_at?: string }
        Update: { removed_count?: number }
        Relationships: []
      }
      strava_webhook_events: {
        Row: { id: number; object_type: string; object_id: number; aspect_type: string; owner_id: number; revoked: boolean; attempts: number; received_at: string }
        Insert: { object_type: string; object_id: number; aspect_type: string; owner_id: number; revoked?: boolean; attempts?: number }
        Update: { attempts?: number }
        Relationships: []
      }
      strava_oauth_states: {
        Row: {
          athlete_id: string
          created_at: string
          expires_at: string
          state_hash: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          expires_at: string
          state_hash: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          expires_at?: string
          state_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "strava_oauth_states_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_claims: {
        Row: {
          athlete_id: string
          athlete_note: string | null
          created_at: string
          id: string
          prescription_id: string
          status: string
          submitted_at: string | null
          updated_at: string
        }
        Insert: {
          athlete_id: string
          athlete_note?: string | null
          created_at?: string
          id?: string
          prescription_id: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          athlete_note?: string | null
          created_at?: string
          id?: string
          prescription_id?: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_claims_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_claims_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "training_prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      training_preset_selections: {
        Row: {
          id: string
          preset_code: string
          run_days: number[] | null
          race_goal_id: string
          athlete_id: string
          duration_weeks: number
          running_days: number
          long_run_day: number
          weekly_distance_m: number
          recent_long_run_m: number
          status: string
          reviewed_by: string | null
          reviewed_at: string | null
          program_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          preset_code: string
          run_days?: number[] | null
          race_goal_id: string
          athlete_id: string
          duration_weeks: number
          running_days: number
          long_run_day: number
          weekly_distance_m: number
          recent_long_run_m: number
          status?: string
          reviewed_by?: string | null
          reviewed_at?: string | null
          program_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          race_goal_id?: string
          athlete_id?: string
          duration_weeks?: number
          running_days?: number
          long_run_day?: number
          weekly_distance_m?: number
          recent_long_run_m?: number
          status?: string
          reviewed_by?: string | null
          reviewed_at?: string | null
          program_id?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "training_preset_selections_race_goal_id_fkey"; columns: ["race_goal_id"]; isOneToOne: false; referencedRelation: "athlete_race_goals"; referencedColumns: ["id"] },
          { foreignKeyName: "training_preset_selections_athlete_id_fkey"; columns: ["athlete_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "training_preset_selections_reviewed_by_fkey"; columns: ["reviewed_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "training_preset_selections_program_id_fkey"; columns: ["program_id"]; isOneToOne: false; referencedRelation: "training_programs"; referencedColumns: ["id"] },
        ]
      }
      training_presets: {
        Row: {
          code: string
          name: string
          race_distance_m: number
          min_distance_m: number
          max_distance_m: number
          min_weeks: number
          max_weeks: number
          min_weekly_m: number
          min_long_run_m: number
          four_day_min_weekly_m: number
          five_day_min_weekly_m: number
          reference_weekly_m: number
          long_run_start_cap_m: number
          long_run_max_m: number
          sort_order: number
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      training_preset_weeks: {
        Row: {
          preset_code: string
          weeks_to_race: number
          phase: string
          long_run_increment_m: number
          quality_type: string
          quality_distance_m: number
          easy_distance_m: number
        }
        Insert: Record<string, never>
        Update: Record<string, never>
        Relationships: []
      }
      training_program_cancellation_requests: {
        Row: {
          created_at: string
          id: string
          request_reason: string
          requested_at: string
          requested_by: string
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          training_program_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          request_reason: string
          requested_at?: string
          requested_by: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          training_program_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          request_reason?: string
          requested_at?: string
          requested_by?: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          training_program_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_program_cancellation_requests_training_program_id_fkey"
            columns: ["training_program_id"]
            isOneToOne: false
            referencedRelation: "training_programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_program_cancellation_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_program_cancellation_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_schedule_revision_previews: {
        Row: {
          applied_revision_id: string | null
          created_at: string
          created_by: string
          effective_date: string
          expires_at: string
          id: string
          payload: Json
          source_hash: string
          summary: Json
          training_program_id: string
        }
        Insert: {
          applied_revision_id?: string | null
          created_at?: string
          created_by: string
          effective_date: string
          expires_at?: string
          id?: string
          payload: Json
          source_hash: string
          summary: Json
          training_program_id: string
        }
        Update: {
          applied_revision_id?: string | null
          created_at?: string
          created_by?: string
          effective_date?: string
          expires_at?: string
          id?: string
          payload?: Json
          source_hash?: string
          summary?: Json
          training_program_id?: string
        }
        Relationships: []
      }
      training_schedule_revisions: {
        Row: {
          applied_at: string
          created_by: string
          effective_date: string
          id: string
          preview_id: string
          source_hash: string
          summary: Json
          training_program_id: string
        }
        Insert: {
          applied_at?: string
          created_by: string
          effective_date: string
          id?: string
          preview_id: string
          source_hash: string
          summary: Json
          training_program_id: string
        }
        Update: {
          applied_at?: string
          created_by?: string
          effective_date?: string
          id?: string
          preview_id?: string
          source_hash?: string
          summary?: Json
          training_program_id?: string
        }
        Relationships: []
      }
      training_import_previews: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          imported_program_id: string | null
          payload: Json
          race_goal_id: string
          source_hash: string
          template_version: number
          warnings: Json
        }
        Insert: {
          created_at?: string
          created_by: string
          expires_at?: string
          id?: string
          imported_program_id?: string | null
          payload: Json
          race_goal_id: string
          source_hash: string
          template_version: number
          warnings?: Json
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          imported_program_id?: string | null
          payload?: Json
          race_goal_id?: string
          source_hash?: string
          template_version?: number
          warnings?: Json
        }
        Relationships: [
          {
            foreignKeyName: "training_import_previews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_import_previews_imported_program_id_fkey"
            columns: ["imported_program_id"]
            isOneToOne: true
            referencedRelation: "training_programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_import_previews_race_goal_id_fkey"
            columns: ["race_goal_id"]
            isOneToOne: false
            referencedRelation: "athlete_race_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      training_prescriptions: {
        Row: {
          created_at: string
          description: string | null
          id: string
          scheduled_date: string
          title: string
          training_menu: string
          training_week_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          scheduled_date: string
          title: string
          training_menu: string
          training_week_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          scheduled_date?: string
          title?: string
          training_menu?: string
          training_week_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_prescriptions_training_week_id_fkey"
            columns: ["training_week_id"]
            isOneToOne: false
            referencedRelation: "training_weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      training_programs: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          created_by: string
          description: string | null
          end_date: string
          evaluation_mode: string
          id: string
          name: string
          race_goal_id: string
          start_date: string
          tracking_start_date: string
          status: string
          updated_at: string
        }
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          end_date: string
          id?: string
          name: string
          race_goal_id: string
          start_date: string
          tracking_start_date?: string
          status?: string
          updated_at?: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          end_date?: string
          id?: string
          name?: string
          race_goal_id?: string
          start_date?: string
          tracking_start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_programs_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_programs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_programs_race_goal_id_fkey"
            columns: ["race_goal_id"]
            isOneToOne: false
            referencedRelation: "athlete_race_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      training_weeks: {
        Row: {
          created_at: string
          end_date: string
          id: string
          phase: string
          planning_status: string
          start_date: string
          training_program_id: string
          updated_at: string
          week_number: number
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          phase: string
          planning_status?: string
          start_date: string
          training_program_id: string
          updated_at?: string
          week_number: number
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          phase?: string
          planning_status?: string
          start_date?: string
          training_program_id?: string
          updated_at?: string
          week_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "training_weeks_training_program_id_fkey"
            columns: ["training_program_id"]
            isOneToOne: false
            referencedRelation: "training_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      training_week_reviews: {
        Row: {
          coach_comment: string | null
          created_at: string
          fulfillment_rating: number
          id: string
          reviewed_by: string
          training_week_id: string
          updated_at: string
        }
        Insert: {
          coach_comment?: string | null
          created_at?: string
          fulfillment_rating: number
          id?: string
          reviewed_by: string
          training_week_id: string
          updated_at?: string
        }
        Update: {
          coach_comment?: string | null
          created_at?: string
          fulfillment_rating?: number
          id?: string
          reviewed_by?: string
          training_week_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_week_reviews_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_week_reviews_training_week_id_fkey"
            columns: ["training_week_id"]
            isOneToOne: true
            referencedRelation: "training_weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: number
          role_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          role_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          role_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      validation_checks: {
        Row: {
          actual_text: string | null
          actual_value: number | null
          check_type: string
          created_at: string
          id: string
          message: string
          result: string
          sequence_order: number
          target_text: string | null
          target_value: number | null
          unit: string | null
          validation_id: string
        }
        Insert: {
          actual_text?: string | null
          actual_value?: number | null
          check_type: string
          created_at?: string
          id?: string
          message: string
          result: string
          sequence_order: number
          target_text?: string | null
          target_value?: number | null
          unit?: string | null
          validation_id: string
        }
        Update: {
          actual_text?: string | null
          actual_value?: number | null
          check_type?: string
          created_at?: string
          id?: string
          message?: string
          result?: string
          sequence_order?: number
          target_text?: string | null
          target_value?: number | null
          unit?: string | null
          validation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "validation_checks_validation_id_fkey"
            columns: ["validation_id"]
            isOneToOne: false
            referencedRelation: "claim_validations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_my_coach: { Args: { p_coach_id: string }; Returns: undefined }
      list_coaches: { Args: never; Returns: { coach_id: string; full_name: string | null; is_mine: boolean }[] }
      own_program_is_uncoached: { Args: { p_program_id: string }; Returns: boolean }
      remove_my_coach: { Args: { p_coach_id: string }; Returns: undefined }
      apply_training_schedule_revision: { Args: { p_preview_id: string }; Returns: string }
      select_training_preset: { Args: { p_preset_code: string; p_race_goal_id: string; p_duration_weeks: number; p_run_days: number[]; p_long_run_day: number; p_weekly_distance_m: number; p_recent_long_run_m: number }; Returns: string }
      create_personal_race_goal: { Args: { p_distance_m: number; p_event_date: string; p_target_finish_time_sec?: number | null }; Returns: string }
      cancel_own_preset_program: { Args: { p_program_id: string; p_reason?: string }; Returns: string }
      complete_own_preset_race_goal: { Args: { p_race_goal_id: string }; Returns: string }
      create_training_schedule_revision_preview: {
        Args: { p_program_id: string; p_effective_date: string; p_source_hash: string; p_payload: Json; p_summary: Json }
        Returns: string
      }
      submit_research_survey_response: { Args: { p_sus01: number; p_sus02: number; p_sus03: number; p_sus04: number; p_sus05: number; p_sus06: number; p_sus07: number; p_sus08: number; p_sus09: number; p_sus10: number; p_tm01: number; p_tm02: number; p_tm03: number; p_ev01: number; p_ev02: number; p_ev03: number; p_ac01: number; p_ac02: number; p_ac03: number; p_consent_given: boolean; p_consent_version: string }; Returns: string }
      export_research_survey_responses: { Args: Record<PropertyKey, never>; Returns: Array<{ participant_id: string; participant_roles: string[]; survey_version: string; submitted_at: string; sus01: number; sus02: number; sus03: number; sus04: number; sus05: number; sus06: number; sus07: number; sus08: number; sus09: number; sus10: number; tm01: number; tm02: number; tm03: number; ev01: number; ev02: number; ev03: number; ac01: number; ac02: number; ac03: number; sus_score: number; tm_mean: number; ev_mean: number; ac_mean: number }> }
      set_research_survey_campaign: { Args: { p_is_open: boolean; p_closes_at?: string | null }; Returns: undefined }
      register_push_subscription: { Args: { p_endpoint: string; p_p256dh: string; p_auth: string }; Returns: string }
      push_subscription_is_active: { Args: { p_endpoint: string }; Returns: boolean }
      revoke_push_subscription: { Args: { p_endpoint: string }; Returns: boolean }
      revoke_all_push_subscriptions: { Args: Record<PropertyKey, never>; Returns: number }
      claim_push_deliveries: { Args: { p_limit?: number }; Returns: Array<{ delivery_id: string; notification_id: string; endpoint: string; p256dh: string; auth_secret: string; title: string; body: string; target_path: string | null; attempt_number: number }> }
      finish_push_delivery: { Args: { p_delivery_id: string; p_outcome: string; p_http_status?: number | null }; Returns: undefined }
      mark_notification_read: {
        Args: { p_notification_id: string }
        Returns: boolean
      }
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cancel_training_program: {
        Args: { p_cancellation_reason: string; p_program_id: string }
        Returns: string
      }
      delete_draft_training_program: {
        Args: { p_program_id: string }
        Returns: string
      }
      request_training_program_cancellation: {
        Args: { p_program_id: string; p_request_reason: string }
        Returns: string
      }
      review_training_program_cancellation: {
        Args: { p_decision: string; p_request_id: string; p_review_reason?: string | null }
        Returns: string
      }
      copy_training_program: {
        Args: {
          p_destination_race_goal_id: string
          p_source_program_id: string
        }
        Returns: string
      }
      complete_coached_race_goal: {
        Args: { p_race_goal_id: string }
        Returns: string
      }
      create_race_result: {
        Args: {
          p_athlete_race_goal_id: string
          p_finish_time_sec?: number | null
          p_notes?: string | null
          p_status: string
        }
        Returns: Database["public"]["Tables"]["race_results"]["Row"]
      }
      update_race_result: {
        Args: {
          p_finish_time_sec?: number | null
          p_notes?: string | null
          p_race_result_id: string
          p_status: string
        }
        Returns: Database["public"]["Tables"]["race_results"]["Row"]
      }
      race_result_actor_can_access_goal: {
        Args: { p_goal_id: string }
        Returns: boolean
      }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
          full_name: string | null
          email: string | null
          roles: string[]
        }[]
      }
      admin_list_user_strava_states: {
        Args: Record<PropertyKey, never>
        Returns: { user_id: string; strava_connected: boolean }[]
      }
      admin_get_user_password_status: {
        Args: { p_user_id: string }
        Returns: { user_id: string; must_change_password: boolean }[]
      }
      current_user_must_change_password: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      set_user_must_change_password: {
        Args: { p_user_id: string; p_required: boolean }
        Returns: undefined
      }
      get_authorized_program_claim_states: {
        Args: { p_program_ids: string[] }
        Returns: {
          claim_status: string | null
          prescription_id: string
          program_id: string
        }[]
      }
      can_read_training_claim: {
        Args: { p_claim_id: string }
        Returns: boolean
      }
      can_review_activity_evidence: {
        Args: { p_activity_id: string }
        Returns: boolean
      }
      can_review_training_claim: {
        Args: { p_claim_id: string }
        Returns: boolean
      }
      can_review_training_week: {
        Args: { p_training_week_id: string }
        Returns: boolean
      }
      can_revise_published_training_week: {
        Args: { p_week_id: string }
        Returns: boolean
      }
      create_published_week_prescription: {
        Args: {
          p_components: Json
          p_description: string
          p_scheduled_date: string
          p_title: string
          p_training_menu: string
          p_week_id: string
        }
        Returns: string
      }
      import_draft_training_week: {
        Args: { p_week: Json; p_week_id: string }
        Returns: number
      }
      update_published_week_prescription: {
        Args: {
          p_components: Json
          p_description: string
          p_prescription_id: string
          p_scheduled_date: string
          p_title: string
          p_training_menu: string
        }
        Returns: string
      }
      can_read_training_week_review: {
        Args: { p_training_week_id: string }
        Returns: boolean
      }
      save_training_activity_comment: {
        Args: { p_claim_activity_id: string; p_coach_comment: string }
        Returns: string
      }
      save_training_week_review: {
        Args: {
          p_coach_comment?: string | null
          p_fulfillment_rating: number
          p_training_week_id: string
        }
        Returns: string
      }
      claim_strava_activity_sync: {
        Args: {
          p_athlete_id: string
          p_lease_seconds?: number
          p_lock_token: string
        }
        Returns: {
          activity_sync_cursor_at: string
          sync_state: string
        }[]
      }
      current_user_strava_permission: { Args: Record<PropertyKey, never>; Returns: boolean }
      admin_get_user_strava_status: {
        Args: { p_user_id: string }
        Returns: {
          user_id: string
          permission_allowed: boolean
          permission_granted_at: string | null
          connection_status: string | null
          last_successful_sync_at: string | null
        }[]
      }
      admin_allow_strava_connection: { Args: { p_user_id: string }; Returns: undefined }
      admin_revoke_strava_permission: { Args: { p_user_id: string }; Returns: undefined }
      claim_strava_token_refresh: {
        Args: {
          p_athlete_id: string
          p_lease_seconds?: number
          p_lock_token: string
          p_refresh_before: string
        }
        Returns: {
          access_token_ciphertext: string
          access_token_expires_at: string
          access_token_iv: string
          refresh_state: string
          refresh_token_ciphertext: string
          refresh_token_iv: string
          token_version: number
        }[]
      }
      complete_strava_activity_sync: {
        Args: {
          p_activities: Json
          p_athlete_id: string
          p_lock_token: string
          p_sync_started_at: string
        }
        Returns: {
          created_count: number
          locked_count: number
          unchanged_count: number
          updated_count: number
        }[]
      }
      complete_strava_token_refresh: {
        Args: {
          p_access_token_ciphertext: string
          p_access_token_expires_at: string
          p_access_token_iv: string
          p_athlete_id: string
          p_lock_token: string
          p_refresh_token_ciphertext: string
          p_refresh_token_iv: string
          p_token_version: number
        }
        Returns: boolean
      }
      confirm_training_import: {
        Args: { p_preview_id: string }
        Returns: string
      }
      consume_strava_oauth_state: {
        Args: { p_state_hash: string }
        Returns: boolean
      }
      create_strava_oauth_state: {
        Args: { p_expires_at: string; p_state_hash: string }
        Returns: undefined
      }
      create_training_claim_draft: {
        Args: {
          p_activity_ids: string[]
          p_athlete_note?: string
          p_prescription_id: string
        }
        Returns: string
      }
      create_training_prescription_with_component: {
        Args: {
          p_component_type: string
          p_description?: string
          p_distance_per_rep_m?: number
          p_instruction?: string
          p_recovery_duration_sec?: number
          p_repetitions?: number
          p_scheduled_date: string
          p_sequence_order: number
          p_target_distance_m?: number
          p_target_duration_sec?: number
          p_target_pace_max_sec_per_km?: number
          p_target_pace_min_sec_per_km?: number
          p_title: string
          p_training_menu: string
          p_training_week_id: string
        }
        Returns: string
      }
      start_training_week_plan: {
        Args: { p_program_id: string; p_week_date: string; p_phase?: string }
        Returns: string
      }
      extend_and_start_next_training_week: {
        Args: { p_program_id: string }
        Returns: string
      }
      create_draft_week_prescription: {
        Args: {
          p_week_id: string
          p_training_menu: string
          p_scheduled_date: string
          p_title: string
          p_description: string
          p_components: Json
        }
        Returns: string
      }
      update_draft_week_prescription: {
        Args: {
          p_prescription_id: string
          p_training_menu: string
          p_scheduled_date: string
          p_title: string
          p_description: string
          p_components: Json
        }
        Returns: string
      }
      delete_draft_week_prescription: {
        Args: { p_prescription_id: string }
        Returns: string
      }
      publish_training_week: {
        Args: { p_week_id: string }
        Returns: string
      }
      redact_strava_activities: { Args: { p_ids: string[] }; Returns: number }
      purge_expired_strava_data: { Args: Record<PropertyKey, never>; Returns: number }
      delete_strava_data: { Args: { p_athlete_id: string; p_reason: string }; Returns: number }
      record_strava_consent: { Args: { p_version: string }; Returns: undefined }
      confirm_strava_activity: {
        Args: { p_activity_id: string; p_distance_m: number; p_duration_sec: number; p_rpe: number; p_notes: string | null }
        Returns: string
      }
      refill_removed_activity: {
        Args: { p_activity_id: string; p_distance_m: number; p_duration_sec: number; p_rpe: number }
        Returns: boolean
      }
      redact_confirmed_strava_runs: { Args: { p_athlete_id: string; p_reference_id?: string }; Returns: number }
      delete_strava_connection: {
        Args: { p_athlete_id: string }
        Returns: boolean
      }
      delete_training_claim_draft: {
        Args: { p_claim_id: string }
        Returns: undefined
      }
      evaluate_training_claim_internal: {
        Args: { p_claim_id: string }
        Returns: string
      }
      fail_strava_activity_sync: {
        Args: {
          p_athlete_id: string
          p_error_code: string
          p_lock_token: string
          p_require_reauth?: boolean
          p_sync_status: string
        }
        Returns: boolean
      }
      get_strava_connection_credentials: {
        Args: { p_athlete_id: string }
        Returns: {
          access_token_ciphertext: string
          access_token_expires_at: string
          access_token_iv: string
          connection_status: string
          granted_scopes: string[]
          refresh_token_ciphertext: string
          refresh_token_iv: string
          strava_athlete_id: number
          token_version: number
        }[]
      }
      has_role: { Args: { p_role_code: string }; Returns: boolean }
      release_strava_token_refresh: {
        Args: {
          p_athlete_id: string
          p_lock_token: string
          p_token_version: number
        }
        Returns: boolean
      }
      review_training_claim: {
        Args: { p_claim_id: string; p_result: string; p_reviewer_note?: string }
        Returns: {
          automatic_result: string
          claim_id: string
          created_at: string
          evaluated_at: string
          evaluation_source: string
          id: string
          result: string
          reviewed_at: string | null
          reviewer_id: string | null
          reviewer_note: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "claim_validations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_active_race_goal: {
        Args: {
          p_notes?: string
          p_race_id: string
          p_target_finish_time_sec: number | null
        }
        Returns: {
          athlete_id: string
          created_at: string
          id: string
          notes: string | null
          race_id: string
          status: string
          target_finish_time_sec: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "athlete_race_goals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_training_claim: {
        Args: { p_claim_id: string }
        Returns: {
          athlete_id: string
          athlete_note: string | null
          created_at: string
          id: string
          prescription_id: string
          status: string
          submitted_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "training_claims"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_strava_activity_context: {
        Args: {
          p_activity_id: string
          p_notes: string | null
          p_rpe: number | null
        }
        Returns: string
      }
      upsert_strava_connection: {
        Args: {
          p_access_token_ciphertext: string
          p_access_token_expires_at: string
          p_access_token_iv: string
          p_athlete_id: string
          p_connection_status: string
          p_granted_scopes: string[]
          p_refresh_token_ciphertext: string
          p_refresh_token_iv: string
          p_strava_athlete_id: number
          p_strava_display_name: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
