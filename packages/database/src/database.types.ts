export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      activity_types: {
        Row: {
          canonical_key: string | null;
          created_at: string;
          hidden_at: string | null;
          id: string;
          is_system: boolean;
          label: string;
          owner_user_id: string | null;
          supports_distance: boolean;
          supports_duration: boolean;
        };
        Insert: {
          canonical_key?: string | null;
          created_at?: string;
          hidden_at?: string | null;
          id?: string;
          is_system?: boolean;
          label: string;
          owner_user_id?: string | null;
          supports_distance?: boolean;
          supports_duration?: boolean;
        };
        Update: {
          canonical_key?: string | null;
          created_at?: string;
          hidden_at?: string | null;
          id?: string;
          is_system?: boolean;
          label?: string;
          owner_user_id?: string | null;
          supports_distance?: boolean;
          supports_duration?: boolean;
        };
        Relationships: [];
      };
      app_releases: {
        Row: {
          deployed_at: string;
          environment: string;
          git_sha: string;
          notes: string | null;
          version: string;
        };
        Insert: {
          deployed_at: string;
          environment: string;
          git_sha: string;
          notes?: string | null;
          version: string;
        };
        Update: {
          deployed_at?: string;
          environment?: string;
          git_sha?: string;
          notes?: string | null;
          version?: string;
        };
        Relationships: [];
      };
      body_metric_entries: {
        Row: {
          created_at: string;
          id: string;
          metric: string;
          recorded_on: string;
          user_id: string;
          value: number;
        };
        Insert: {
          created_at?: string;
          id?: string;
          metric: string;
          recorded_on: string;
          user_id: string;
          value: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          metric?: string;
          recorded_on?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [];
      };
      body_metrics_consents: {
        Row: {
          granted_at: string;
          id: string;
          notice_version: string;
          user_id: string;
          withdrawn_at: string | null;
        };
        Insert: {
          granted_at?: string;
          id?: string;
          notice_version: string;
          user_id: string;
          withdrawn_at?: string | null;
        };
        Update: {
          granted_at?: string;
          id?: string;
          notice_version?: string;
          user_id?: string;
          withdrawn_at?: string | null;
        };
        Relationships: [];
      };
      challenge_participants: {
        Row: {
          bingo_cells: number[];
          challenge_id: string;
          goal_label: string | null;
          invited_at: string;
          manual_pct: number;
          responded_at: string | null;
          status: string;
          target_value: number | null;
          team: number | null;
          user_id: string;
        };
        Insert: {
          bingo_cells?: number[];
          challenge_id: string;
          goal_label?: string | null;
          invited_at?: string;
          manual_pct?: number;
          responded_at?: string | null;
          status?: string;
          target_value?: number | null;
          team?: number | null;
          user_id: string;
        };
        Update: {
          bingo_cells?: number[];
          challenge_id?: string;
          goal_label?: string | null;
          invited_at?: string;
          manual_pct?: number;
          responded_at?: string | null;
          status?: string;
          target_value?: number | null;
          team?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'challenge_participants_challenge_id_fkey';
            columns: ['challenge_id'];
            isOneToOne: false;
            referencedRelation: 'challenges';
            referencedColumns: ['id'];
          },
        ];
      };
      challenges: {
        Row: {
          cancelled_at: string | null;
          created_at: string;
          creator_user_id: string | null;
          ends_on: string;
          format: string;
          id: string;
          metric: string;
          mode: string;
          starts_on: string;
          target_sessions: number | null;
          title: string;
        };
        Insert: {
          cancelled_at?: string | null;
          created_at?: string;
          creator_user_id?: string | null;
          ends_on: string;
          format: string;
          id?: string;
          metric?: string;
          mode?: string;
          starts_on: string;
          target_sessions?: number | null;
          title: string;
        };
        Update: {
          cancelled_at?: string | null;
          created_at?: string;
          creator_user_id?: string | null;
          ends_on?: string;
          format?: string;
          id?: string;
          metric?: string;
          mode?: string;
          starts_on?: string;
          target_sessions?: number | null;
          title?: string;
        };
        Relationships: [];
      };
      close_friend_flags: {
        Row: {
          enabled: boolean;
          friend_user_id: string;
          owner_user_id: string;
          updated_at: string;
        };
        Insert: {
          enabled?: boolean;
          friend_user_id: string;
          owner_user_id: string;
          updated_at?: string;
        };
        Update: {
          enabled?: boolean;
          friend_user_id?: string;
          owner_user_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      close_friend_requests: {
        Row: {
          created_at: string;
          recipient_user_id: string;
          requester_user_id: string;
        };
        Insert: {
          created_at?: string;
          recipient_user_id: string;
          requester_user_id: string;
        };
        Update: {
          created_at?: string;
          recipient_user_id?: string;
          requester_user_id?: string;
        };
        Relationships: [];
      };
      comments: {
        Row: {
          author_user_id: string;
          body: string;
          created_at: string;
          edited_at: string | null;
          hidden_at: string | null;
          id: string;
          post_id: string;
          private_to_post_author: boolean;
        };
        Insert: {
          author_user_id: string;
          body: string;
          created_at?: string;
          edited_at?: string | null;
          hidden_at?: string | null;
          id?: string;
          post_id: string;
          private_to_post_author?: boolean;
        };
        Update: {
          author_user_id?: string;
          body?: string;
          created_at?: string;
          edited_at?: string | null;
          hidden_at?: string | null;
          id?: string;
          post_id?: string;
          private_to_post_author?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'comments_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: false;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          },
        ];
      };
      communes: {
        Row: {
          department: string;
          id: string;
          lat: number;
          lon: number;
          name: string;
          population: number | null;
          search_name: string;
        };
        Insert: {
          department: string;
          id: string;
          lat: number;
          lon: number;
          name: string;
          population?: number | null;
          search_name: string;
        };
        Update: {
          department?: string;
          id?: string;
          lat?: number;
          lon?: number;
          name?: string;
          population?: number | null;
          search_name?: string;
        };
        Relationships: [];
      };
      encouragements: {
        Row: {
          client_request_id: string | null;
          created_at: string;
          id: string;
          quick_reaction_key: string;
          read_at: string | null;
          recipient_user_id: string;
          sender_user_id: string;
          session_id: string | null;
        };
        Insert: {
          client_request_id?: string | null;
          created_at?: string;
          id?: string;
          quick_reaction_key: string;
          read_at?: string | null;
          recipient_user_id: string;
          sender_user_id: string;
          session_id?: string | null;
        };
        Update: {
          client_request_id?: string | null;
          created_at?: string;
          id?: string;
          quick_reaction_key?: string;
          read_at?: string | null;
          recipient_user_id?: string;
          sender_user_id?: string;
          session_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'encouragements_reaction_fk';
            columns: ['quick_reaction_key'];
            isOneToOne: false;
            referencedRelation: 'social_reaction_catalog';
            referencedColumns: ['key'];
          },
          {
            foreignKeyName: 'encouragements_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      feedback_reports: {
        Row: {
          category: string;
          created_at: string;
          id: string;
          kind: string;
          metadata: NonNullable<Json>;
          route_path: string;
          severity: string;
          status: string;
          summary: string;
          user_id: string;
        };
        Insert: {
          category: string;
          created_at?: string;
          id?: string;
          kind: string;
          metadata?: NonNullable<Json>;
          route_path: string;
          severity: string;
          status?: string;
          summary: string;
          user_id: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          metadata?: NonNullable<Json>;
          route_path?: string;
          severity?: string;
          status?: string;
          summary?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      friendships: {
        Row: {
          addressee_user_id: string;
          created_at: string;
          ended_at: string | null;
          id: string;
          requester_user_id: string;
          responded_at: string | null;
          status: Database['public']['Enums']['friendship_status'];
          updated_at: string;
        };
        Insert: {
          addressee_user_id: string;
          created_at?: string;
          ended_at?: string | null;
          id?: string;
          requester_user_id: string;
          responded_at?: string | null;
          status?: Database['public']['Enums']['friendship_status'];
          updated_at?: string;
        };
        Update: {
          addressee_user_id?: string;
          created_at?: string;
          ended_at?: string | null;
          id?: string;
          requester_user_id?: string;
          responded_at?: string | null;
          status?: Database['public']['Enums']['friendship_status'];
          updated_at?: string;
        };
        Relationships: [];
      };
      name_search_consents: {
        Row: {
          accepted_at: string;
          user_id: string;
        };
        Insert: {
          accepted_at?: string;
          user_id: string;
        };
        Update: {
          accepted_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notification_person_preferences: {
        Row: {
          category: Database['public']['Enums']['notification_category'];
          enabled: boolean;
          source_user_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          category: Database['public']['Enums']['notification_category'];
          enabled: boolean;
          source_user_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          category?: Database['public']['Enums']['notification_category'];
          enabled?: boolean;
          source_user_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          category: Database['public']['Enums']['notification_category'];
          enabled: boolean;
          quiet_hours_end: string | null;
          quiet_hours_start: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          category: Database['public']['Enums']['notification_category'];
          enabled?: boolean;
          quiet_hours_end?: string | null;
          quiet_hours_start?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          category?: Database['public']['Enums']['notification_category'];
          enabled?: boolean;
          quiet_hours_end?: string | null;
          quiet_hours_start?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      outing_participants: {
        Row: {
          joined_at: string;
          outing_id: string;
          slot_id: string | null;
          user_id: string;
        };
        Insert: {
          joined_at?: string;
          outing_id: string;
          slot_id?: string | null;
          user_id: string;
        };
        Update: {
          joined_at?: string;
          outing_id?: string;
          slot_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'outing_participants_outing_id_fkey';
            columns: ['outing_id'];
            isOneToOne: false;
            referencedRelation: 'outings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'outing_participants_slot_id_fkey';
            columns: ['slot_id'];
            isOneToOne: false;
            referencedRelation: 'routine_slots';
            referencedColumns: ['id'];
          },
        ];
      };
      outings: {
        Row: {
          activity_type_id: string;
          cancelled_at: string | null;
          commune_id: string;
          created_at: string;
          distance_km: number | null;
          duration_minutes: number;
          id: string;
          is_public: boolean;
          organizer_user_id: string;
          start_time: string;
          title: string;
          weekday: number;
        };
        Insert: {
          activity_type_id: string;
          cancelled_at?: string | null;
          commune_id: string;
          created_at?: string;
          distance_km?: number | null;
          duration_minutes: number;
          id?: string;
          is_public?: boolean;
          organizer_user_id: string;
          start_time: string;
          title: string;
          weekday: number;
        };
        Update: {
          activity_type_id?: string;
          cancelled_at?: string | null;
          commune_id?: string;
          created_at?: string;
          distance_km?: number | null;
          duration_minutes?: number;
          id?: string;
          is_public?: boolean;
          organizer_user_id?: string;
          start_time?: string;
          title?: string;
          weekday?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'outings_activity_type_id_fkey';
            columns: ['activity_type_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'outings_commune_id_fkey';
            columns: ['commune_id'];
            isOneToOne: false;
            referencedRelation: 'communes';
            referencedColumns: ['id'];
          },
        ];
      };
      planning_event_reasons: {
        Row: {
          created_at: string;
          free_text: string | null;
          id: string;
          planning_event_id: string;
          priority: Database['public']['Enums']['reason_priority'];
          reason_id: number;
        };
        Insert: {
          created_at?: string;
          free_text?: string | null;
          id?: string;
          planning_event_id: string;
          priority: Database['public']['Enums']['reason_priority'];
          reason_id: number;
        };
        Update: {
          created_at?: string;
          free_text?: string | null;
          id?: string;
          planning_event_id?: string;
          priority?: Database['public']['Enums']['reason_priority'];
          reason_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'planning_event_reasons_planning_event_id_fkey';
            columns: ['planning_event_id'];
            isOneToOne: false;
            referencedRelation: 'session_planning_events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'planning_event_reasons_reason_id_fkey';
            columns: ['reason_id'];
            isOneToOne: false;
            referencedRelation: 'reason_catalog';
            referencedColumns: ['id'];
          },
        ];
      };
      post_reactions: {
        Row: {
          created_at: string;
          post_id: string;
          reaction_key: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          post_id: string;
          reaction_key: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          post_id?: string;
          reaction_key?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'post_reactions_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: false;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          },
        ];
      };
      posts: {
        Row: {
          author_user_id: string;
          body: string;
          created_at: string;
          edited_at: string | null;
          hidden_at: string | null;
          id: string;
          photo_path: string | null;
          visibility: Database['public']['Enums']['post_visibility'];
        };
        Insert: {
          author_user_id: string;
          body?: string;
          created_at?: string;
          edited_at?: string | null;
          hidden_at?: string | null;
          id?: string;
          photo_path?: string | null;
          visibility?: Database['public']['Enums']['post_visibility'];
        };
        Update: {
          author_user_id?: string;
          body?: string;
          created_at?: string;
          edited_at?: string | null;
          hidden_at?: string | null;
          id?: string;
          photo_path?: string | null;
          visibility?: Database['public']['Enums']['post_visibility'];
        };
        Relationships: [];
      };
      practice_profile_changes: {
        Row: {
          changed_at: string;
          field_name: string;
          id: string;
          new_value: Json | null;
          old_value: Json | null;
          source: Database['public']['Enums']['practice_change_source'];
          user_id: string;
        };
        Insert: {
          changed_at?: string;
          field_name: string;
          id?: string;
          new_value?: Json | null;
          old_value?: Json | null;
          source: Database['public']['Enums']['practice_change_source'];
          user_id: string;
        };
        Update: {
          changed_at?: string;
          field_name?: string;
          id?: string;
          new_value?: Json | null;
          old_value?: Json | null;
          source?: Database['public']['Enums']['practice_change_source'];
          user_id?: string;
        };
        Relationships: [];
      };
      practice_profiles: {
        Row: {
          created_at: string;
          current_situation: Database['public']['Enums']['current_situation'];
          goal_text: string | null;
          normal_sessions_per_week: number;
          realistic_min_sessions_per_week: number;
          updated_at: string;
          user_id: string;
          why_text: string | null;
        };
        Insert: {
          created_at?: string;
          current_situation: Database['public']['Enums']['current_situation'];
          goal_text?: string | null;
          normal_sessions_per_week: number;
          realistic_min_sessions_per_week: number;
          updated_at?: string;
          user_id: string;
          why_text?: string | null;
        };
        Update: {
          created_at?: string;
          current_situation?: Database['public']['Enums']['current_situation'];
          goal_text?: string | null;
          normal_sessions_per_week?: number;
          realistic_min_sessions_per_week?: number;
          updated_at?: string;
          user_id?: string;
          why_text?: string | null;
        };
        Relationships: [];
      };
      profile_photos: {
        Row: {
          image_webp: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          image_webp: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          image_webp?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          locale: string;
          onboarding_completed_at: string | null;
          review_day_of_week: number | null;
          review_time_local: string | null;
          social_handle: string | null;
          theme_preference: Database['public']['Enums']['theme_preference'];
          timezone: string;
          updated_at: string;
          user_id: string;
          week_starts_on: string;
        };
        Insert: {
          created_at?: string;
          display_name: string;
          locale?: string;
          onboarding_completed_at?: string | null;
          review_day_of_week?: number | null;
          review_time_local?: string | null;
          social_handle?: string | null;
          theme_preference?: Database['public']['Enums']['theme_preference'];
          timezone?: string;
          updated_at?: string;
          user_id: string;
          week_starts_on?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          locale?: string;
          onboarding_completed_at?: string | null;
          review_day_of_week?: number | null;
          review_time_local?: string | null;
          social_handle?: string | null;
          theme_preference?: Database['public']['Enums']['theme_preference'];
          timezone?: string;
          updated_at?: string;
          user_id?: string;
          week_starts_on?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string;
          endpoint: string;
          id: string;
          last_validated_at: string | null;
          p256dh: string;
          revoked_at: string | null;
          user_agent_summary: string | null;
          user_id: string;
        };
        Insert: {
          auth: string;
          created_at?: string;
          endpoint: string;
          id?: string;
          last_validated_at?: string | null;
          p256dh: string;
          revoked_at?: string | null;
          user_agent_summary?: string | null;
          user_id: string;
        };
        Update: {
          auth?: string;
          created_at?: string;
          endpoint?: string;
          id?: string;
          last_validated_at?: string | null;
          p256dh?: string;
          revoked_at?: string | null;
          user_agent_summary?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      reason_catalog: {
        Row: {
          active: boolean;
          id: number;
          key: string;
          label_fr: string;
          sort_order: number;
        };
        Insert: {
          active?: boolean;
          id?: never;
          key: string;
          label_fr: string;
          sort_order: number;
        };
        Update: {
          active?: boolean;
          id?: never;
          key?: string;
          label_fr?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      routine_events: {
        Row: {
          change_type: string;
          changed_at: string;
          changed_fields: string[];
          id: number;
          is_initial: boolean;
          slot_id: string;
          source: string;
          user_id: string;
        };
        Insert: {
          change_type: string;
          changed_at?: string;
          changed_fields?: string[];
          id?: never;
          is_initial: boolean;
          slot_id: string;
          source?: string;
          user_id: string;
        };
        Update: {
          change_type?: string;
          changed_at?: string;
          changed_fields?: string[];
          id?: never;
          is_initial?: boolean;
          slot_id?: string;
          source?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      routine_slot_details: {
        Row: {
          custom_tag_ids: string[];
          elevation_gain_meters: number | null;
          elevation_loss_meters: number | null;
          label_keys: string[];
          slot_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          custom_tag_ids?: string[];
          elevation_gain_meters?: number | null;
          elevation_loss_meters?: number | null;
          label_keys?: string[];
          slot_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          custom_tag_ids?: string[];
          elevation_gain_meters?: number | null;
          elevation_loss_meters?: number | null;
          label_keys?: string[];
          slot_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'routine_slot_details_slot_id_fkey';
            columns: ['slot_id'];
            isOneToOne: true;
            referencedRelation: 'routine_slots';
            referencedColumns: ['id'];
          },
        ];
      };
      routine_slots: {
        Row: {
          activity_type_id: string;
          company: Database['public']['Enums']['session_company'] | null;
          created_at: string;
          fixed_time: string | null;
          id: string;
          moment: string | null;
          plan_b_description: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          updated_at: string;
          user_id: string;
          weekday: number | null;
        };
        Insert: {
          activity_type_id: string;
          company?: Database['public']['Enums']['session_company'] | null;
          created_at?: string;
          fixed_time?: string | null;
          id?: string;
          moment?: string | null;
          plan_b_description?: string | null;
          planned_distance_meters?: number | null;
          planned_duration_minutes?: number | null;
          updated_at?: string;
          user_id: string;
          weekday?: number | null;
        };
        Update: {
          activity_type_id?: string;
          company?: Database['public']['Enums']['session_company'] | null;
          created_at?: string;
          fixed_time?: string | null;
          id?: string;
          moment?: string | null;
          plan_b_description?: string | null;
          planned_distance_meters?: number | null;
          planned_duration_minutes?: number | null;
          updated_at?: string;
          user_id?: string;
          weekday?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'routine_slots_activity_type_id_fkey';
            columns: ['activity_type_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id'];
          },
        ];
      };
      session_adaptations: {
        Row: {
          changed_activity: boolean;
          changed_distance: boolean;
          changed_duration: boolean;
          changed_other: boolean;
          changed_perceived_intensity: boolean;
          changed_timing: boolean;
          other_text: string | null;
          session_id: string;
        };
        Insert: {
          changed_activity?: boolean;
          changed_distance?: boolean;
          changed_duration?: boolean;
          changed_other?: boolean;
          changed_perceived_intensity?: boolean;
          changed_timing?: boolean;
          other_text?: string | null;
          session_id: string;
        };
        Update: {
          changed_activity?: boolean;
          changed_distance?: boolean;
          changed_duration?: boolean;
          changed_other?: boolean;
          changed_perceived_intensity?: boolean;
          changed_timing?: boolean;
          other_text?: string | null;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'session_adaptations_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: true;
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      session_details: {
        Row: {
          custom_tag_ids: string[];
          elevation_gain_meters: number | null;
          elevation_loss_meters: number | null;
          from_routine: boolean;
          label_keys: string[];
          session_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          custom_tag_ids?: string[];
          elevation_gain_meters?: number | null;
          elevation_loss_meters?: number | null;
          from_routine?: boolean;
          label_keys?: string[];
          session_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          custom_tag_ids?: string[];
          elevation_gain_meters?: number | null;
          elevation_loss_meters?: number | null;
          from_routine?: boolean;
          label_keys?: string[];
          session_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'session_details_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: true;
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      session_feelings: {
        Row: {
          feeling_score: number;
          recorded_at: string;
          session_id: string;
        };
        Insert: {
          feeling_score: number;
          recorded_at?: string;
          session_id: string;
        };
        Update: {
          feeling_score?: number;
          recorded_at?: string;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'session_feelings_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: true;
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      session_planning_events: {
        Row: {
          event_type: Database['public']['Enums']['planning_event_type'];
          id: string;
          new_date: string | null;
          new_precision: Database['public']['Enums']['planning_precision'] | null;
          new_time: string | null;
          new_week_start: string | null;
          occurred_at: string;
          previous_date: string | null;
          previous_precision: Database['public']['Enums']['planning_precision'] | null;
          previous_time: string | null;
          previous_week_start: string | null;
          session_id: string;
          user_id: string;
        };
        Insert: {
          event_type: Database['public']['Enums']['planning_event_type'];
          id?: string;
          new_date?: string | null;
          new_precision?: Database['public']['Enums']['planning_precision'] | null;
          new_time?: string | null;
          new_week_start?: string | null;
          occurred_at?: string;
          previous_date?: string | null;
          previous_precision?: Database['public']['Enums']['planning_precision'] | null;
          previous_time?: string | null;
          previous_week_start?: string | null;
          session_id: string;
          user_id: string;
        };
        Update: {
          event_type?: Database['public']['Enums']['planning_event_type'];
          id?: string;
          new_date?: string | null;
          new_precision?: Database['public']['Enums']['planning_precision'] | null;
          new_time?: string | null;
          new_week_start?: string | null;
          occurred_at?: string;
          previous_date?: string | null;
          previous_precision?: Database['public']['Enums']['planning_precision'] | null;
          previous_time?: string | null;
          previous_week_start?: string | null;
          session_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'session_planning_events_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      session_result_reasons: {
        Row: {
          created_at: string;
          free_text: string | null;
          id: string;
          priority: Database['public']['Enums']['reason_priority'];
          reason_id: number;
          session_id: string;
        };
        Insert: {
          created_at?: string;
          free_text?: string | null;
          id?: string;
          priority: Database['public']['Enums']['reason_priority'];
          reason_id: number;
          session_id: string;
        };
        Update: {
          created_at?: string;
          free_text?: string | null;
          id?: string;
          priority?: Database['public']['Enums']['reason_priority'];
          reason_id?: number;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'session_result_reasons_reason_id_fkey';
            columns: ['reason_id'];
            isOneToOne: false;
            referencedRelation: 'reason_catalog';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'session_result_reasons_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      session_sharing_overrides: {
        Row: {
          allowed: boolean;
          owner_user_id: string;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
          session_id: string;
          updated_at: string;
          viewer_user_id: string;
        };
        Insert: {
          allowed: boolean;
          owner_user_id: string;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
          session_id: string;
          updated_at?: string;
          viewer_user_id: string;
        };
        Update: {
          allowed?: boolean;
          owner_user_id?: string;
          permission_key?: Database['public']['Enums']['sharing_permission_key'];
          session_id?: string;
          updated_at?: string;
          viewer_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'session_sharing_overrides_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      sessions: {
        Row: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        Insert: {
          activity_type_id: string;
          actual_activity_type_id?: string | null;
          actual_distance_meters?: number | null;
          actual_duration_minutes?: number | null;
          actual_started_at?: string | null;
          client_request_id?: string | null;
          company?: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer?: string | null;
          counterfactual_saved?: boolean;
          created_at?: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions?: string[];
          id?: string;
          intention_note?: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description?: string | null;
          planned_date?: string | null;
          planned_distance_meters?: number | null;
          planned_duration_minutes?: number | null;
          planned_moment?: string | null;
          planned_time?: string | null;
          planned_week_start?: string | null;
          planning_precision?: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at?: string | null;
          result_client_request_id?: string | null;
          result_recorded_at?: string | null;
          result_request_fingerprint?: string | null;
          result_status?: Database['public']['Enums']['session_result_status'] | null;
          updated_at?: string;
          used_plan_b?: boolean;
          user_id: string;
        };
        Update: {
          activity_type_id?: string;
          actual_activity_type_id?: string | null;
          actual_distance_meters?: number | null;
          actual_duration_minutes?: number | null;
          actual_started_at?: string | null;
          client_request_id?: string | null;
          company?: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer?: string | null;
          counterfactual_saved?: boolean;
          created_at?: string;
          current_planning_state?: Database['public']['Enums']['planning_state'];
          day_conditions?: string[];
          id?: string;
          intention_note?: string | null;
          origin?: Database['public']['Enums']['session_origin'];
          plan_b_description?: string | null;
          planned_date?: string | null;
          planned_distance_meters?: number | null;
          planned_duration_minutes?: number | null;
          planned_moment?: string | null;
          planned_time?: string | null;
          planned_week_start?: string | null;
          planning_precision?: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at?: string | null;
          result_client_request_id?: string | null;
          result_recorded_at?: string | null;
          result_request_fingerprint?: string | null;
          result_status?: Database['public']['Enums']['session_result_status'] | null;
          updated_at?: string;
          used_plan_b?: boolean;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'sessions_activity_type_id_fkey';
            columns: ['activity_type_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sessions_actual_activity_type_id_fkey';
            columns: ['actual_activity_type_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id'];
          },
        ];
      };
      sharing_person_overrides: {
        Row: {
          allowed: boolean;
          owner_user_id: string;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
          updated_at: string;
          viewer_user_id: string;
        };
        Insert: {
          allowed: boolean;
          owner_user_id: string;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
          updated_at?: string;
          viewer_user_id: string;
        };
        Update: {
          allowed?: boolean;
          owner_user_id?: string;
          permission_key?: Database['public']['Enums']['sharing_permission_key'];
          updated_at?: string;
          viewer_user_id?: string;
        };
        Relationships: [];
      };
      sharing_presets: {
        Row: {
          allowed: boolean;
          audience: Database['public']['Enums']['sharing_audience'];
          owner_user_id: string;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
          updated_at: string;
        };
        Insert: {
          allowed: boolean;
          audience: Database['public']['Enums']['sharing_audience'];
          owner_user_id: string;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
          updated_at?: string;
        };
        Update: {
          allowed?: boolean;
          audience?: Database['public']['Enums']['sharing_audience'];
          owner_user_id?: string;
          permission_key?: Database['public']['Enums']['sharing_permission_key'];
          updated_at?: string;
        };
        Relationships: [];
      };
      social_preferences: {
        Row: {
          comment_mode: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          comment_mode?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          comment_mode?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      social_reaction_catalog: {
        Row: {
          active: boolean;
          key: string;
          label_fr: string;
          sort_order: number;
        };
        Insert: {
          active?: boolean;
          key: string;
          label_fr: string;
          sort_order: number;
        };
        Update: {
          active?: boolean;
          key?: string;
          label_fr?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      support_request_recipients: {
        Row: {
          recipient_user_id: string;
          responded_at: string | null;
          response_reaction_key: string | null;
          support_request_id: string;
        };
        Insert: {
          recipient_user_id: string;
          responded_at?: string | null;
          response_reaction_key?: string | null;
          support_request_id: string;
        };
        Update: {
          recipient_user_id?: string;
          responded_at?: string | null;
          response_reaction_key?: string | null;
          support_request_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'support_request_recipients_reaction_fk';
            columns: ['response_reaction_key'];
            isOneToOne: false;
            referencedRelation: 'social_reaction_catalog';
            referencedColumns: ['key'];
          },
          {
            foreignKeyName: 'support_request_recipients_support_request_id_fkey';
            columns: ['support_request_id'];
            isOneToOne: false;
            referencedRelation: 'support_requests';
            referencedColumns: ['id'];
          },
        ];
      };
      support_requests: {
        Row: {
          client_request_id: string | null;
          closed_at: string | null;
          created_at: string;
          id: string;
          request_fingerprint: string | null;
          requester_user_id: string;
        };
        Insert: {
          client_request_id?: string | null;
          closed_at?: string | null;
          created_at?: string;
          id?: string;
          request_fingerprint?: string | null;
          requester_user_id: string;
        };
        Update: {
          client_request_id?: string | null;
          closed_at?: string | null;
          created_at?: string;
          id?: string;
          request_fingerprint?: string | null;
          requester_user_id?: string;
        };
        Relationships: [];
      };
      trend_evidence: {
        Row: {
          created_at: string;
          evidence_type: string;
          id: string;
          planning_event_id: string | null;
          reason_id: number | null;
          session_id: string | null;
          trend_id: string;
        };
        Insert: {
          created_at?: string;
          evidence_type: string;
          id?: string;
          planning_event_id?: string | null;
          reason_id?: number | null;
          session_id?: string | null;
          trend_id: string;
        };
        Update: {
          created_at?: string;
          evidence_type?: string;
          id?: string;
          planning_event_id?: string | null;
          reason_id?: number | null;
          session_id?: string | null;
          trend_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'trend_evidence_planning_event_id_fkey';
            columns: ['planning_event_id'];
            isOneToOne: false;
            referencedRelation: 'session_planning_events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trend_evidence_reason_id_fkey';
            columns: ['reason_id'];
            isOneToOne: false;
            referencedRelation: 'reason_catalog';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trend_evidence_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'sessions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trend_evidence_trend_id_fkey';
            columns: ['trend_id'];
            isOneToOne: false;
            referencedRelation: 'trends';
            referencedColumns: ['id'];
          },
        ];
      };
      trends: {
        Row: {
          algorithm_version: string;
          created_at: string;
          denominator: number | null;
          evidence_summary: NonNullable<Json>;
          generated_at: string;
          id: string;
          linked_adjustment_id: string | null;
          numerator: number | null;
          statement: string;
          status: Database['public']['Enums']['trend_status'];
          suppressed_until: string | null;
          title: string;
          trend_type: Database['public']['Enums']['trend_type'];
          updated_at: string;
          user_id: string;
          window_end: string;
          window_start: string;
        };
        Insert: {
          algorithm_version: string;
          created_at?: string;
          denominator?: number | null;
          evidence_summary?: NonNullable<Json>;
          generated_at?: string;
          id?: string;
          linked_adjustment_id?: string | null;
          numerator?: number | null;
          statement: string;
          status?: Database['public']['Enums']['trend_status'];
          suppressed_until?: string | null;
          title: string;
          trend_type: Database['public']['Enums']['trend_type'];
          updated_at?: string;
          user_id: string;
          window_end: string;
          window_start: string;
        };
        Update: {
          algorithm_version?: string;
          created_at?: string;
          denominator?: number | null;
          evidence_summary?: NonNullable<Json>;
          generated_at?: string;
          id?: string;
          linked_adjustment_id?: string | null;
          numerator?: number | null;
          statement?: string;
          status?: Database['public']['Enums']['trend_status'];
          suppressed_until?: string | null;
          title?: string;
          trend_type?: Database['public']['Enums']['trend_type'];
          updated_at?: string;
          user_id?: string;
          window_end?: string;
          window_start?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'trends_linked_adjustment_id_fkey';
            columns: ['linked_adjustment_id'];
            isOneToOne: false;
            referencedRelation: 'weekly_adjustments';
            referencedColumns: ['id'];
          },
        ];
      };
      user_activity_preferences: {
        Row: {
          activity_type_id: string;
          created_at: string;
          sort_order: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          activity_type_id: string;
          created_at?: string;
          sort_order?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          activity_type_id?: string;
          created_at?: string;
          sort_order?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_activity_preferences_activity_type_id_fkey';
            columns: ['activity_type_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id'];
          },
        ];
      };
      user_blocks: {
        Row: {
          blocked_user_id: string;
          blocker_user_id: string;
          created_at: string;
        };
        Insert: {
          blocked_user_id: string;
          blocker_user_id: string;
          created_at?: string;
        };
        Update: {
          blocked_user_id?: string;
          blocker_user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      user_custom_tags: {
        Row: {
          created_at: string;
          id: string;
          label: string;
          tone: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          label: string;
          tone?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          label?: string;
          tone?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_goal_entries: {
        Row: {
          created_at: string;
          goal_id: string;
          id: string;
          recorded_on: string;
          user_id: string;
          value: number;
        };
        Insert: {
          created_at?: string;
          goal_id: string;
          id?: string;
          recorded_on: string;
          user_id: string;
          value: number;
        };
        Update: {
          created_at?: string;
          goal_id?: string;
          id?: string;
          recorded_on?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'user_goal_entries_goal_id_fkey';
            columns: ['goal_id'];
            isOneToOne: false;
            referencedRelation: 'user_goals';
            referencedColumns: ['id'];
          },
        ];
      };
      user_goals: {
        Row: {
          category: string;
          created_at: string;
          current_value: number | null;
          deadline_mode: string;
          due_on: string | null;
          flexible_period: string | null;
          id: string;
          start_value: number | null;
          status: string;
          target_value: number | null;
          title: string;
          unit: string | null;
          updated_at: string;
          user_id: string;
          visibility: Database['public']['Enums']['post_visibility'];
        };
        Insert: {
          category: string;
          created_at?: string;
          current_value?: number | null;
          deadline_mode?: string;
          due_on?: string | null;
          flexible_period?: string | null;
          id?: string;
          start_value?: number | null;
          status?: string;
          target_value?: number | null;
          title: string;
          unit?: string | null;
          updated_at?: string;
          user_id: string;
          visibility?: Database['public']['Enums']['post_visibility'];
        };
        Update: {
          category?: string;
          created_at?: string;
          current_value?: number | null;
          deadline_mode?: string;
          due_on?: string | null;
          flexible_period?: string | null;
          id?: string;
          start_value?: number | null;
          status?: string;
          target_value?: number | null;
          title?: string;
          unit?: string | null;
          updated_at?: string;
          user_id?: string;
          visibility?: Database['public']['Enums']['post_visibility'];
        };
        Relationships: [];
      };
      weekly_adjustments: {
        Row: {
          adjustment_type: Database['public']['Enums']['adjustment_type'];
          applied_at: string;
          free_text: string | null;
          id: string;
          new_value: Json | null;
          previous_value: Json | null;
          user_id: string;
          weekly_review_id: string;
        };
        Insert: {
          adjustment_type: Database['public']['Enums']['adjustment_type'];
          applied_at?: string;
          free_text?: string | null;
          id?: string;
          new_value?: Json | null;
          previous_value?: Json | null;
          user_id: string;
          weekly_review_id: string;
        };
        Update: {
          adjustment_type?: Database['public']['Enums']['adjustment_type'];
          applied_at?: string;
          free_text?: string | null;
          id?: string;
          new_value?: Json | null;
          previous_value?: Json | null;
          user_id?: string;
          weekly_review_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'weekly_adjustments_weekly_review_id_fkey';
            columns: ['weekly_review_id'];
            isOneToOne: false;
            referencedRelation: 'weekly_reviews';
            referencedColumns: ['id'];
          },
        ];
      };
      weekly_contracts: {
        Row: {
          frozen_at: string;
          initial_count: number;
          paused: boolean;
          revised_count: number;
          revised_manual: boolean;
          updated_at: string;
          user_id: string;
          week_start: string;
        };
        Insert: {
          frozen_at?: string;
          initial_count: number;
          paused?: boolean;
          revised_count: number;
          revised_manual?: boolean;
          updated_at?: string;
          user_id: string;
          week_start: string;
        };
        Update: {
          frozen_at?: string;
          initial_count?: number;
          paused?: boolean;
          revised_count?: number;
          revised_manual?: boolean;
          updated_at?: string;
          user_id?: string;
          week_start?: string;
        };
        Relationships: [];
      };
      weekly_reviews: {
        Row: {
          completed_at: string;
          created_at: string;
          factual_snapshot: NonNullable<Json>;
          helped_or_complicated_text: string | null;
          id: string;
          last_client_request_id: string | null;
          updated_at: string;
          user_id: string;
          wants_change: Database['public']['Enums']['weekly_change_answer'];
          week_start: string;
        };
        Insert: {
          completed_at?: string;
          created_at?: string;
          factual_snapshot: NonNullable<Json>;
          helped_or_complicated_text?: string | null;
          id?: string;
          last_client_request_id?: string | null;
          updated_at?: string;
          user_id: string;
          wants_change: Database['public']['Enums']['weekly_change_answer'];
          week_start: string;
        };
        Update: {
          completed_at?: string;
          created_at?: string;
          factual_snapshot?: NonNullable<Json>;
          helped_or_complicated_text?: string | null;
          id?: string;
          last_client_request_id?: string | null;
          updated_at?: string;
          user_id?: string;
          wants_change?: Database['public']['Enums']['weekly_change_answer'];
          week_start?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_friend_invite: {
        Args: { p_token: string };
        Returns: {
          addressee_user_id: string;
          created_at: string;
          ended_at: string | null;
          id: string;
          requester_user_id: string;
          responded_at: string | null;
          status: Database['public']['Enums']['friendship_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'friendships';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      activate_session_plan_b: {
        Args: {
          p_counterfactual_answer?: string;
          p_day_conditions?: string[];
          p_mark_completed?: boolean;
          p_session_id: string;
        };
        Returns: Json;
      };
      add_my_session_measures: {
        Args: {
          p_actual_distance_meters?: number;
          p_actual_duration_minutes?: number;
          p_feeling_score?: number;
          p_session_id: string;
        };
        Returns: undefined;
      };
      admin_adaptation_metrics: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_answer_evolution: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_cancel_community_challenge: { Args: { p_challenge_id: string }; Returns: boolean };
      admin_cancel_friend_request: { Args: { p_request_id: string }; Returns: boolean };
      admin_cohort_overview: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active_last_7_days_count: number;
          encouragements_last_42_days_count: number;
          onboarding_completed_count: number;
          participants_count: number;
          sessions_last_7_days_count: number;
          support_requests_last_42_days_count: number;
          trends_last_42_days_count: number;
          weekly_reviews_last_7_days_count: number;
        }[];
      };
      admin_company_adherence: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_contract_adherence: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_create_community_challenge: {
        Args: {
          p_ends_on: string;
          p_starts_on: string;
          p_target_sessions: number;
          p_title: string;
        };
        Returns: string;
      };
      admin_custom_labels: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_export_research: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_get_account_signup_open: { Args: Record<PropertyKey, never>; Returns: boolean };
      admin_goal_trajectories: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_group_sankey: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_h1_classification: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_h1_weekly_metrics: {
        Args: { p_week_start: string };
        Returns: {
          cancelled_count: number;
          completed_adapted_count: number;
          completed_as_planned_count: number;
          completed_plus_count: number;
          participant_code: string;
          planned_count: number;
          rescheduled_events_count: number;
          rest_decision_count: number;
          spontaneous_count: number;
          weekly_review_completed: boolean;
        }[];
      };
      admin_h2_mechanisms: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_h2_metrics: {
        Args: Record<PropertyKey, never>;
        Returns: {
          accepted_friendships_count: number;
          close_friend_flags_count: number;
          encouragements_received_count: number;
          encouragements_sent_count: number;
          participant_code: string;
          support_requests_received_count: number;
          support_requests_responded_count: number;
          support_requests_sent_count: number;
        }[];
      };
      admin_install_funnel: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_list_community_challenges: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_list_feedback_reports: { Args: { p_limit?: number; p_status?: string }; Returns: Json };
      admin_list_pending_social: { Args: { p_limit?: number }; Returns: Json };
      admin_list_social_content: {
        Args: { p_comments_before?: string; p_limit?: number; p_posts_before?: string };
        Returns: Json;
      };
      admin_notification_health: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active_push_subscriptions_count: number;
          cancelled_last_24h_count: number;
          failed_last_24h_count: number;
          oldest_pending_age_seconds: number;
          pending_count: number;
          processing_count: number;
          retrying_pending_count: number;
          revoked_push_subscriptions_count: number;
          sent_last_24h_count: number;
          stale_processing_count: number;
        }[];
      };
      admin_notify_waitlist_open: { Args: Record<PropertyKey, never>; Returns: number };
      admin_participant_followup: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_participant_list: {
        Args: Record<PropertyKey, never>;
        Returns: {
          consent_verified_at: string;
          enrolled_at: string;
          participant_code: string;
          research_data_allowed: boolean;
          study_completed_at: string;
          study_version: string;
          withdrawn_at: string;
        }[];
      };
      admin_participant_summary: {
        Args: { p_participant_code: string };
        Returns: {
          app_version_at_entry: string;
          behavioral_data_visible: boolean;
          consent_verified_at: string;
          current_week_review_completed: boolean;
          enrolled_at: string;
          onboarding_completed_at: string;
          participant_code: string;
          study_completed_at: string;
          study_version: string;
          weeks_since_enrollment: number;
          withdrawn_at: string;
        }[];
      };
      admin_platform_activity: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_recent_technical_events: {
        Args: { p_limit?: number };
        Returns: {
          app_version: string;
          error_code: string;
          event_id: string;
          occurred_at: string;
          resolved_at: string;
          severity: string;
          source: string;
        }[];
      };
      admin_resolve_technical_event: { Args: { p_event_id: string }; Returns: boolean };
      admin_revoke_invitation: { Args: { p_invitation_id: string }; Returns: boolean };
      admin_set_account_signup_open: { Args: { p_open: boolean }; Returns: boolean };
      admin_set_content_hidden: {
        Args: { p_hidden: boolean; p_id: string; p_kind: string };
        Returns: boolean;
      };
      admin_set_enrollment_open: { Args: { p_open: boolean }; Returns: boolean };
      admin_set_statistics_exclusion: {
        Args: { p_kind: string; p_participant_code: string };
        Returns: Json;
      };
      admin_set_waitlist_retention: { Args: { p_days: number }; Returns: number };
      admin_statistics_exclusion: { Args: { p_participant_code: string }; Returns: Json };
      admin_study_funnel: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_study_status: {
        Args: Record<PropertyKey, never>;
        Returns: {
          action_type: string;
          completed_at: string;
          due_at: string;
          participant_code: string;
          status: string;
        }[];
      };
      admin_technical_summary: {
        Args: Record<PropertyKey, never>;
        Returns: {
          critical_last_24h_count: number;
          latest_release_deployed_at: string;
          latest_release_version: string;
          unresolved_error_count: number;
        }[];
      };
      admin_update_feedback_report_status: {
        Args: { p_report_id: string; p_status: string };
        Returns: Json;
      };
      admin_waitlist_overview: { Args: { p_limit?: number }; Returns: Json };
      block_user: { Args: { p_target_user_id: string }; Returns: boolean };
      cancel_challenge: { Args: { p_challenge_id: string }; Returns: boolean };
      cancel_notification_job: {
        Args: { p_claim_token: string; p_error_code: string; p_job_id: string };
        Returns: boolean;
      };
      cancel_outing: { Args: { p_outing_id: string }; Returns: boolean };
      choose_my_challenge_team: {
        Args: { p_challenge_id: string; p_team: number };
        Returns: boolean;
      };
      choose_study_withdrawal_data: { Args: { p_choice: string }; Returns: Json };
      claim_due_notification_jobs: {
        Args: { p_limit?: number };
        Returns: {
          category: Database['public']['Enums']['notification_category'];
          claim_token: string;
          due_at: string;
          job_id: string;
          user_id: string;
        }[];
      };
      claim_email_outbox: {
        Args: { p_limit?: number };
        Returns: {
          claim_token: string;
          email_id: string;
          kind: string;
          payload: Json;
          recipient: string;
        }[];
      };
      clear_person_notification_preference: {
        Args: {
          p_category: Database['public']['Enums']['notification_category'];
          p_source_user_id: string;
        };
        Returns: boolean;
      };
      clear_person_sharing_override: {
        Args: {
          p_permission_key: Database['public']['Enums']['sharing_permission_key'];
          p_viewer_user_id: string;
        };
        Returns: boolean;
      };
      clear_session_sharing_override: {
        Args: {
          p_permission_key: Database['public']['Enums']['sharing_permission_key'];
          p_session_id: string;
          p_viewer_user_id: string;
        };
        Returns: boolean;
      };
      close_support_request: {
        Args: { p_support_request_id: string };
        Returns: {
          client_request_id: string | null;
          closed_at: string | null;
          created_at: string;
          id: string;
          request_fingerprint: string | null;
          requester_user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'support_requests';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      complete_email_outbox: {
        Args: {
          p_claim_token: string;
          p_email_id: string;
          p_error_code?: string;
          p_retryable?: boolean;
          p_success: boolean;
        };
        Returns: string;
      };
      complete_notification_job: {
        Args: {
          p_claim_token: string;
          p_error_code?: string;
          p_job_id: string;
          p_success: boolean;
        };
        Returns: boolean;
      };
      complete_onboarding: {
        Args: {
          p_activity_type_ids: string[];
          p_current_situation: Database['public']['Enums']['current_situation'];
          p_display_name: string;
          p_goal_text: string;
          p_normal_sessions_per_week: number;
          p_realistic_min_sessions_per_week: number;
          p_social_handle: string;
          p_timezone?: string;
          p_why_text: string;
        };
        Returns: undefined;
      };
      create_challenge: {
        Args: {
          p_ends_on: string;
          p_format: string;
          p_goal_label?: string;
          p_metric?: string;
          p_mode?: string;
          p_starts_on: string;
          p_target_value?: number;
          p_title: string;
        };
        Returns: string;
      };
      create_comment: {
        Args: { p_body: string; p_post_id: string; p_private_to_post_author?: boolean };
        Returns: string;
      };
      create_custom_activity: {
        Args: { p_label: string; p_supports_distance?: boolean; p_supports_duration?: boolean };
        Returns: {
          canonical_key: string | null;
          created_at: string;
          hidden_at: string | null;
          id: string;
          is_system: boolean;
          label: string;
          owner_user_id: string | null;
          supports_distance: boolean;
          supports_duration: boolean;
        };
        SetofOptions: {
          from: '*';
          to: 'activity_types';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_custom_tag: { Args: { p_label: string; p_tone?: string }; Returns: Json };
      create_friend_invite: {
        Args: { p_expires_hours?: number };
        Returns: {
          expires_at: string;
          token: string;
        }[];
      };
      create_my_goal: {
        Args: {
          p_category: string;
          p_current_value?: number;
          p_deadline_mode?: string;
          p_due_on?: string;
          p_flexible_period?: string;
          p_target_value?: number;
          p_title: string;
          p_unit?: string;
        };
        Returns: Json;
      };
      create_outing: {
        Args: {
          p_activity_type_id: string;
          p_commune_id: string;
          p_distance_km?: number;
          p_duration_minutes: number;
          p_is_public?: boolean;
          p_start_time: string;
          p_title: string;
          p_weekday: number;
        };
        Returns: string;
      };
      create_planned_session: {
        Args: {
          p_activity_type_id: string;
          p_client_request_id?: string;
          p_intention_note?: string;
          p_planned_date?: string;
          p_planned_distance_meters?: number;
          p_planned_duration_minutes?: number;
          p_planned_time?: string;
          p_planned_week_start?: string;
          p_planning_precision: Database['public']['Enums']['planning_precision'];
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_post: {
        Args: {
          p_body: string;
          p_photo_path?: string;
          p_visibility?: Database['public']['Enums']['post_visibility'];
        };
        Returns: string;
      };
      create_prepared_session: {
        Args: {
          p_activity_type_id: string;
          p_client_request_id?: string;
          p_intention_note?: string;
          p_plan_b_description?: string;
          p_planned_date?: string;
          p_planned_distance_meters?: number;
          p_planned_duration_minutes?: number;
          p_planned_moment?: string;
          p_planned_time?: string;
          p_planned_week_start?: string;
          p_planning_precision: Database['public']['Enums']['planning_precision'];
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_spontaneous_session: {
        Args: {
          p_activity_type_id: string;
          p_actual_distance_meters?: number;
          p_actual_duration_minutes?: number;
          p_actual_started_at?: string;
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_spontaneous_session_idempotent: {
        Args: {
          p_activity_type_id: string;
          p_actual_distance_meters?: number;
          p_actual_duration_minutes?: number;
          p_actual_started_at: string;
          p_client_request_id: string;
          p_feeling_score?: number;
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_support_request: {
        Args: { p_recipient_user_ids: string[] };
        Returns: {
          client_request_id: string | null;
          closed_at: string | null;
          created_at: string;
          id: string;
          request_fingerprint: string | null;
          requester_user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'support_requests';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_support_request_idempotent: {
        Args: { p_client_request_id: string; p_recipient_user_ids: string[] };
        Returns: {
          client_request_id: string | null;
          closed_at: string | null;
          created_at: string;
          id: string;
          request_fingerprint: string | null;
          requester_user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'support_requests';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      defer_my_questionnaire: { Args: { p_milestone: string }; Returns: Json };
      delete_comment: { Args: { p_comment_id: string }; Returns: boolean };
      delete_custom_tag: { Args: { p_tag_id: string }; Returns: Json };
      delete_my_account: { Args: { p_confirmation: string }; Returns: Json };
      delete_my_body_metric: { Args: { p_metric: string; p_recorded_on: string }; Returns: Json };
      delete_my_goal: { Args: { p_goal_id: string }; Returns: Json };
      delete_my_routine_slot: { Args: { p_id: string }; Returns: undefined };
      delete_planned_session: {
        Args: { p_expected_updated_at: string; p_session_id: string };
        Returns: string;
      };
      delete_post: { Args: { p_post_id: string }; Returns: string };
      enqueue_study_milestone_emails: { Args: Record<PropertyKey, never>; Returns: number };
      evaluate_trends:
        | {
            Args: Record<PropertyKey, never>;
            Returns: {
              algorithm_version: string;
              created_at: string;
              denominator: number | null;
              evidence_summary: NonNullable<Json>;
              generated_at: string;
              id: string;
              linked_adjustment_id: string | null;
              numerator: number | null;
              statement: string;
              status: Database['public']['Enums']['trend_status'];
              suppressed_until: string | null;
              title: string;
              trend_type: Database['public']['Enums']['trend_type'];
              updated_at: string;
              user_id: string;
              window_end: string;
              window_start: string;
            }[];
            SetofOptions: {
              from: '*';
              to: 'trends';
              isOneToOne: false;
              isSetofReturn: true;
            };
          }
        | {
            Args: { p_as_of: string };
            Returns: {
              algorithm_version: string;
              created_at: string;
              denominator: number | null;
              evidence_summary: NonNullable<Json>;
              generated_at: string;
              id: string;
              linked_adjustment_id: string | null;
              numerator: number | null;
              statement: string;
              status: Database['public']['Enums']['trend_status'];
              suppressed_until: string | null;
              title: string;
              trend_type: Database['public']['Enums']['trend_type'];
              updated_at: string;
              user_id: string;
              window_end: string;
              window_start: string;
            }[];
            SetofOptions: {
              from: '*';
              to: 'trends';
              isOneToOne: false;
              isSetofReturn: true;
            };
          };
      export_my_data: { Args: Record<PropertyKey, never>; Returns: Json };
      find_people: {
        Args: { p_query?: string };
        Returns: {
          display_name: string;
          image_webp: string;
          mutual_friends: number;
          relation: string;
          user_id: string;
        }[];
      };
      get_active_friend_invites: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          expires_at: string;
          id: string;
          max_uses: number;
          used_count: number;
        }[];
      };
      get_challenge: { Args: { p_challenge_id: string }; Returns: Json };
      get_circle_photos: {
        Args: Record<PropertyKey, never>;
        Returns: {
          image_webp: string;
          user_id: string;
        }[];
      };
      get_circle_relationships: {
        Args: Record<PropertyKey, never>;
        Returns: {
          can_request_support: boolean;
          display_name: string;
          friendship_id: string;
          is_close_friend: boolean;
          other_user_id: string;
          relationship_status: string;
          request_direction: string;
          social_handle: string;
          updated_at: string;
        }[];
      };
      get_close_friend_requests: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          direction: string;
          other_user_id: string;
        }[];
      };
      get_effective_sharing_for_person: {
        Args: { p_viewer_user_id: string };
        Returns: {
          allowed: boolean;
          permission_key: string;
        }[];
      };
      get_encouragement_inbox: {
        Args: { p_limit?: number };
        Returns: {
          created_at: string;
          encouragement_id: string;
          reaction_key: string;
          read_at: string;
          sender_display_name: string;
          sender_user_id: string;
          session_id: string;
        }[];
      };
      get_feed: { Args: { p_before?: string; p_limit?: number }; Returns: Json };
      get_friend_goals: { Args: { p_owner_user_id: string }; Returns: Json };
      get_home_circle: { Args: { p_since?: string }; Returns: Json };
      get_home_summary: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_admin_roles: { Args: Record<PropertyKey, never>; Returns: string[] };
      get_my_bilan_elevation: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_bilan_kpis: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_blocked_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          blocked_at: string;
          blocked_user_id: string;
          display_name: string;
        }[];
      };
      get_my_body_metrics: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_custom_tags: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_feedback_reports: { Args: { p_limit?: number }; Returns: Json };
      get_my_goals: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_name_search: { Args: Record<PropertyKey, never>; Returns: boolean };
      get_my_notification_preferences: {
        Args: Record<PropertyKey, never>;
        Returns: {
          category: Database['public']['Enums']['notification_category'];
          enabled: boolean;
          quiet_hours_end: string;
          quiet_hours_start: string;
        }[];
      };
      get_my_person_notification_preferences: {
        Args: { p_source_user_id: string };
        Returns: {
          category: Database['public']['Enums']['notification_category'];
          enabled: boolean;
        }[];
      };
      get_my_person_sharing_overrides: {
        Args: { p_viewer_user_id: string };
        Returns: {
          allowed: boolean;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
        }[];
      };
      get_my_push_subscriptions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          endpoint: string;
          last_validated_at: string;
          revoked_at: string;
          subscription_id: string;
          user_agent_summary: string;
        }[];
      };
      get_my_routine: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_routine_details: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_sent_support_requests: {
        Args: { p_limit?: number };
        Returns: {
          closed_at: string;
          created_at: string;
          recipient_count: number;
          responded_count: number;
          support_request_id: string;
        }[];
      };
      get_my_session_detail: {
        Args: { p_session_id: string };
        Returns: {
          activity_label: string;
          actual_activity_label: string;
          actual_distance_meters: number;
          actual_duration_minutes: number;
          adaptation_labels: string[];
          adaptation_other_text: string;
          company: Database['public']['Enums']['session_company'];
          display_date: string;
          feeling_score: number;
          intention_note: string;
          origin: Database['public']['Enums']['session_origin'];
          planned_activity_label: string;
          planned_date: string;
          planned_distance_meters: number;
          planned_duration_minutes: number;
          planned_time: string;
          planned_week_start: string;
          primary_reason_label: string;
          reason_free_text: string;
          result_recorded_at: string;
          result_status: Database['public']['Enums']['session_result_status'];
          secondary_reason_labels: string[];
          session_id: string;
          was_moved: boolean;
        }[];
      };
      get_my_session_flow_summary: { Args: { p_days?: number }; Returns: Json };
      get_my_session_history: {
        Args: { p_limit?: number };
        Returns: {
          activity_label: string;
          company: Database['public']['Enums']['session_company'];
          display_date: string;
          distance_meters: number;
          duration_minutes: number;
          feeling_score: number;
          origin: Database['public']['Enums']['session_origin'];
          reason_labels: string[];
          result_recorded_at: string;
          result_status: Database['public']['Enums']['session_result_status'];
          session_id: string;
          used_plan_b: boolean;
          was_moved: boolean;
        }[];
      };
      get_my_session_sharing_overrides: {
        Args: { p_session_id: string };
        Returns: {
          allowed: boolean;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
          updated_at: string;
          viewer_display_name: string;
          viewer_user_id: string;
        }[];
      };
      get_my_sharing_presets: {
        Args: Record<PropertyKey, never>;
        Returns: {
          allowed: boolean;
          audience: Database['public']['Enums']['sharing_audience'];
          permission_key: Database['public']['Enums']['sharing_permission_key'];
        }[];
      };
      get_my_study_actions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          action_id: string;
          action_type: string;
          completed_at: string;
          due_at: string;
          external_url: string;
          status: string;
        }[];
      };
      get_my_study_context: {
        Args: Record<PropertyKey, never>;
        Returns: {
          app_version_at_entry: string;
          consent_verified_at: string;
          enrolled_at: string;
          participant_code: string;
          research_data_allowed: boolean;
          study_completed_at: string;
          study_version: string;
          withdrawn_at: string;
        }[];
      };
      get_my_study_overview: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_week_contract: { Args: { p_week_start: string }; Returns: Json };
      get_my_week_kpis: { Args: { p_week_start: string }; Returns: Json };
      get_my_withdrawal_status: { Args: Record<PropertyKey, never>; Returns: Json };
      get_post_comments: { Args: { p_post_id: string }; Returns: Json };
      get_session_details: { Args: { p_session_id: string }; Returns: Json };
      get_social_planned_sessions: {
        Args: { p_limit?: number };
        Returns: {
          activity_label: string;
          owner_display_name: string;
          owner_user_id: string;
          planned_date: string;
          planned_time: string;
          planned_week_start: string;
          session_id: string;
        }[];
      };
      get_social_profile_summary: {
        Args: { p_owner_user_id: string };
        Returns: {
          display_name: string;
          goal_text: string;
          is_close_friend: boolean;
          relationship_status: Database['public']['Enums']['friendship_status'];
          user_id: string;
        }[];
      };
      get_social_recent_activity: {
        Args: { p_limit?: number };
        Returns: {
          activity_label: string;
          distance_meters: number;
          duration_minutes: number;
          feeling_score: number;
          owner_display_name: string;
          owner_user_id: string;
          reason_labels: string[];
          result_status: Database['public']['Enums']['session_result_status'];
          session_id: string;
          was_cancelled: boolean;
          was_moved: boolean;
        }[];
      };
      get_support_request_inbox: {
        Args: { p_limit?: number };
        Returns: {
          closed_at: string;
          created_at: string;
          requester_display_name: string;
          requester_user_id: string;
          responded_at: string;
          response_reaction_key: string;
          support_request_id: string;
        }[];
      };
      get_trend_evidence_details: {
        Args: { p_trend_id: string };
        Returns: {
          activity_label: string;
          evidence_id: string;
          evidence_type: string;
          planning_event_type: string;
          reason_label: string;
          session_date: string;
          session_id: string;
        }[];
      };
      get_week_sessions: {
        Args: { p_week_start: string };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        }[];
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      grant_my_body_metrics_consent: { Args: { p_notice_version?: string }; Returns: Json };
      hide_custom_activity: { Args: { p_activity_type_id: string }; Returns: boolean };
      hook_before_user_created: { Args: { event: Json }; Returns: Json };
      invite_to_challenge: {
        Args: { p_challenge_id: string; p_team?: number; p_user_id: string };
        Returns: boolean;
      };
      join_community_challenge: { Args: { p_challenge_id: string }; Returns: boolean };
      join_outing: { Args: { p_outing_id: string }; Returns: boolean };
      join_study: {
        Args: {
          p_adult_and_informed: boolean;
          p_app_version: string;
          p_data_consent: boolean;
          p_notice_version: string;
        };
        Returns: Json;
      };
      join_waitlist: {
        Args: {
          p_consent: boolean;
          p_email: string;
          p_notice_version?: string;
          p_source?: string;
          p_study_interest?: boolean;
        };
        Returns: Json;
      };
      leave_challenge: { Args: { p_challenge_id: string }; Returns: boolean };
      leave_outing: { Args: { p_keep_slot?: boolean; p_outing_id: string }; Returns: boolean };
      leave_waitlist: { Args: { p_token: string }; Returns: Json };
      list_my_challenges: { Args: Record<PropertyKey, never>; Returns: Json };
      list_orphan_post_photos: {
        Args: { p_older_than?: string };
        Returns: {
          name: string;
        }[];
      };
      notification_job_still_deliverable: {
        Args: { p_claim_token: string; p_job_id: string };
        Returns: boolean;
      };
      purge_unanswered_study_withdrawals: { Args: Record<PropertyKey, never>; Returns: number };
      purge_waitlist: { Args: Record<PropertyKey, never>; Returns: number };
      queue_circle_invite_email: { Args: { p_email: string; p_token: string }; Returns: Json };
      react_to_post: { Args: { p_post_id: string; p_reaction_key?: string }; Returns: string };
      record_install_event: { Args: { p_event: string }; Returns: undefined };
      record_my_body_metric: {
        Args: { p_metric: string; p_recorded_on?: string; p_value: number };
        Returns: Json;
      };
      record_my_goal_progress: { Args: { p_goal_id: string; p_value: number }; Returns: Json };
      record_session_result: {
        Args: {
          p_actual_activity_type_id?: string;
          p_actual_distance_meters?: number;
          p_actual_duration_minutes?: number;
          p_actual_started_at?: string;
          p_adaptation_other_text?: string;
          p_changed_activity?: boolean;
          p_changed_distance?: boolean;
          p_changed_duration?: boolean;
          p_changed_other?: boolean;
          p_changed_perceived_intensity?: boolean;
          p_changed_timing?: boolean;
          p_expected_updated_at: string;
          p_feeling_score?: number;
          p_primary_reason_id?: number;
          p_reason_free_text?: string;
          p_result_status: Database['public']['Enums']['session_result_status'];
          p_secondary_reason_ids?: number[];
          p_session_id: string;
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      record_session_result_idempotent: {
        Args: {
          p_actual_activity_type_id?: string;
          p_actual_distance_meters?: number;
          p_actual_duration_minutes?: number;
          p_actual_started_at?: string;
          p_adaptation_other_text?: string;
          p_changed_activity?: boolean;
          p_changed_distance?: boolean;
          p_changed_duration?: boolean;
          p_changed_other?: boolean;
          p_changed_perceived_intensity?: boolean;
          p_changed_timing?: boolean;
          p_client_request_id?: string;
          p_day_conditions?: string[];
          p_expected_updated_at: string;
          p_feeling_score?: number;
          p_primary_reason_id?: number;
          p_reason_free_text?: string;
          p_result_status: Database['public']['Enums']['session_result_status'];
          p_secondary_reason_ids?: number[];
          p_session_id: string;
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      record_technical_event: {
        Args: {
          p_app_version?: string;
          p_error_code: string;
          p_metadata?: Json;
          p_severity: string;
          p_source: string;
        };
        Returns: string;
      };
      register_push_subscription: {
        Args: {
          p_auth: string;
          p_endpoint: string;
          p_p256dh: string;
          p_user_agent_summary?: string;
        };
        Returns: {
          auth: string;
          created_at: string;
          endpoint: string;
          id: string;
          last_validated_at: string | null;
          p256dh: string;
          revoked_at: string | null;
          user_agent_summary: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'push_subscriptions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      release_stale_notification_jobs: { Args: { p_older_than_minutes?: number }; Returns: number };
      remove_friendship: {
        Args: { p_friendship_id: string };
        Returns: {
          addressee_user_id: string;
          created_at: string;
          ended_at: string | null;
          id: string;
          requester_user_id: string;
          responded_at: string | null;
          status: Database['public']['Enums']['friendship_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'friendships';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      remove_post_photo: { Args: { p_post_id: string }; Returns: string };
      request_friendship_by_handle: {
        Args: { p_social_handle: string };
        Returns: {
          addressee_user_id: string;
          created_at: string;
          ended_at: string | null;
          id: string;
          requester_user_id: string;
          responded_at: string | null;
          status: Database['public']['Enums']['friendship_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'friendships';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      request_friendship_found: {
        Args: { p_user_id: string };
        Returns: {
          addressee_user_id: string;
          created_at: string;
          ended_at: string | null;
          id: string;
          requester_user_id: string;
          responded_at: string | null;
          status: Database['public']['Enums']['friendship_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'friendships';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reschedule_session: {
        Args: {
          p_expected_updated_at: string;
          p_new_date?: string;
          p_new_precision: Database['public']['Enums']['planning_precision'];
          p_new_time?: string;
          p_new_week_start?: string;
          p_session_id: string;
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      resolve_social_permission: {
        Args: {
          p_owner_user_id: string;
          p_permission_key: Database['public']['Enums']['sharing_permission_key'];
          p_session_id: string;
          p_viewer_user_id: string;
        };
        Returns: boolean;
      };
      respond_challenge: {
        Args: {
          p_accept: boolean;
          p_challenge_id: string;
          p_goal_label?: string;
          p_target_value?: number;
        };
        Returns: boolean;
      };
      respond_friendship: {
        Args: { p_accept: boolean; p_friendship_id: string };
        Returns: {
          addressee_user_id: string;
          created_at: string;
          ended_at: string | null;
          id: string;
          requester_user_id: string;
          responded_at: string | null;
          status: Database['public']['Enums']['friendship_status'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'friendships';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      respond_support_request: {
        Args: { p_reaction_key: string; p_support_request_id: string };
        Returns: {
          recipient_user_id: string;
          responded_at: string | null;
          response_reaction_key: string | null;
          support_request_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'support_request_recipients';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      retry_notification_job: {
        Args: { p_claim_token: string; p_error_code: string; p_job_id: string };
        Returns: string;
      };
      revoke_all_push_subscriptions: { Args: Record<PropertyKey, never>; Returns: number };
      revoke_friend_invite: { Args: { p_invite_id: string }; Returns: boolean };
      revoke_push_subscription: { Args: { p_endpoint: string }; Returns: boolean };
      save_my_routine_slot: {
        Args: {
          p_activity_type_id: string;
          p_company?: Database['public']['Enums']['session_company'];
          p_fixed_time?: string;
          p_id: string;
          p_moment?: string;
          p_plan_b_description?: string;
          p_planned_distance_meters?: number;
          p_planned_duration_minutes?: number;
          p_weekday?: number;
        };
        Returns: Json;
      };
      schedule_weekly_review_reminders: {
        Args: { p_as_of?: string; p_weeks_ahead?: number };
        Returns: number;
      };
      search_communes: { Args: { p_limit?: number; p_query: string }; Returns: Json };
      search_outings: { Args: { p_commune_id: string; p_radius_km: number }; Returns: Json };
      send_encouragement: {
        Args: { p_reaction_key: string; p_recipient_user_id: string; p_session_id?: string };
        Returns: {
          client_request_id: string | null;
          created_at: string;
          id: string;
          quick_reaction_key: string;
          read_at: string | null;
          recipient_user_id: string;
          sender_user_id: string;
          session_id: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'encouragements';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      send_encouragement_idempotent: {
        Args: {
          p_client_request_id: string;
          p_reaction_key: string;
          p_recipient_user_id: string;
          p_session_id: string;
        };
        Returns: {
          client_request_id: string | null;
          created_at: string;
          id: string;
          quick_reaction_key: string;
          read_at: string | null;
          recipient_user_id: string;
          sender_user_id: string;
          session_id: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'encouragements';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_activity_preference: {
        Args: { p_activity_type_id: string; p_enabled: boolean; p_sort_order?: number };
        Returns: boolean;
      };
      set_bingo_cell: {
        Args: { p_cell: number; p_challenge_id: string; p_done: boolean };
        Returns: number[];
      };
      set_challenge_cap_progress: {
        Args: { p_challenge_id: string; p_pct: number };
        Returns: boolean;
      };
      set_close_friend: {
        Args: { p_enabled: boolean; p_friend_user_id: string };
        Returns: boolean;
      };
      set_comment_mode: { Args: { p_mode: string }; Returns: string };
      set_my_goal_status: { Args: { p_goal_id: string; p_status: string }; Returns: Json };
      set_my_name_search: { Args: { p_accepted: boolean }; Returns: boolean };
      set_my_profile_photo: { Args: { p_image_webp: string }; Returns: boolean };
      set_my_routine_slot_details: {
        Args: {
          p_custom_tag_ids?: string[];
          p_elevation_gain_meters?: number;
          p_elevation_loss_meters?: number;
          p_label_keys?: string[];
          p_slot_id: string;
        };
        Returns: undefined;
      };
      set_my_session_company: {
        Args: { p_company: Database['public']['Enums']['session_company']; p_session_id: string };
        Returns: undefined;
      };
      set_my_week_pause: {
        Args: { p_paused: boolean; p_target_count?: number; p_week_start: string };
        Returns: {
          frozen_at: string;
          initial_count: number;
          paused: boolean;
          revised_count: number;
          revised_manual: boolean;
          updated_at: string;
          user_id: string;
          week_start: string;
        };
        SetofOptions: {
          from: '*';
          to: 'weekly_contracts';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_notification_preference: {
        Args: {
          p_category: Database['public']['Enums']['notification_category'];
          p_enabled: boolean;
          p_quiet_hours_end?: string;
          p_quiet_hours_start?: string;
        };
        Returns: {
          category: Database['public']['Enums']['notification_category'];
          enabled: boolean;
          quiet_hours_end: string | null;
          quiet_hours_start: string | null;
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'notification_preferences';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_notification_quiet_hours: {
        Args: { p_quiet_hours_end: string; p_quiet_hours_start: string };
        Returns: number;
      };
      set_person_notification_preference: {
        Args: {
          p_category: Database['public']['Enums']['notification_category'];
          p_enabled: boolean;
          p_source_user_id: string;
        };
        Returns: boolean;
      };
      set_person_sharing_override: {
        Args: {
          p_allowed: boolean;
          p_permission_key: Database['public']['Enums']['sharing_permission_key'];
          p_viewer_user_id: string;
        };
        Returns: boolean;
      };
      set_post_photo: { Args: { p_photo_path: string; p_post_id: string }; Returns: string };
      set_session_day_conditions: {
        Args: { p_conditions: string[]; p_session_id: string };
        Returns: Json;
      };
      set_session_details: {
        Args: {
          p_custom_tag_ids?: string[];
          p_elevation_gain_meters?: number;
          p_elevation_loss_meters?: number;
          p_label_keys?: string[];
          p_session_id: string;
        };
        Returns: Json;
      };
      set_session_plan_b: {
        Args: { p_plan_b_description: string; p_session_id: string };
        Returns: Json;
      };
      set_session_sharing_override: {
        Args: {
          p_allowed: boolean;
          p_permission_key: Database['public']['Enums']['sharing_permission_key'];
          p_session_id: string;
          p_viewer_user_id: string;
        };
        Returns: boolean;
      };
      set_sharing_preset: {
        Args: {
          p_allowed: boolean;
          p_audience: Database['public']['Enums']['sharing_audience'];
          p_permission_key: Database['public']['Enums']['sharing_permission_key'];
        };
        Returns: {
          allowed: boolean;
          audience: Database['public']['Enums']['sharing_audience'];
          owner_user_id: string;
          permission_key: Database['public']['Enums']['sharing_permission_key'];
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sharing_presets';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_trend_status: {
        Args: { p_status: Database['public']['Enums']['trend_status']; p_trend_id: string };
        Returns: {
          algorithm_version: string;
          created_at: string;
          denominator: number | null;
          evidence_summary: NonNullable<Json>;
          generated_at: string;
          id: string;
          linked_adjustment_id: string | null;
          numerator: number | null;
          statement: string;
          status: Database['public']['Enums']['trend_status'];
          suppressed_until: string | null;
          title: string;
          trend_type: Database['public']['Enums']['trend_type'];
          updated_at: string;
          user_id: string;
          window_end: string;
          window_start: string;
        };
        SetofOptions: {
          from: '*';
          to: 'trends';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      submit_feedback_report: {
        Args: {
          p_category: string;
          p_kind: string;
          p_metadata?: Json;
          p_route_path: string;
          p_severity: string;
          p_summary: string;
        };
        Returns: Json;
      };
      submit_my_questionnaire: {
        Args: { p_answers: Json; p_app_version: string; p_milestone: string };
        Returns: Json;
      };
      submit_weekly_review:
        | {
            Args: {
              p_helped_or_complicated_text: string;
              p_wants_change: Database['public']['Enums']['weekly_change_answer'];
              p_week_start: string;
            };
            Returns: {
              completed_at: string;
              created_at: string;
              factual_snapshot: NonNullable<Json>;
              helped_or_complicated_text: string | null;
              id: string;
              last_client_request_id: string | null;
              updated_at: string;
              user_id: string;
              wants_change: Database['public']['Enums']['weekly_change_answer'];
              week_start: string;
            };
            SetofOptions: {
              from: '*';
              to: 'weekly_reviews';
              isOneToOne: true;
              isSetofReturn: false;
            };
          }
        | {
            Args: {
              p_client_request_id: string;
              p_expected_updated_at: string;
              p_helped_or_complicated_text: string;
              p_wants_change: Database['public']['Enums']['weekly_change_answer'];
              p_week_start: string;
            };
            Returns: {
              completed_at: string;
              created_at: string;
              factual_snapshot: NonNullable<Json>;
              helped_or_complicated_text: string | null;
              id: string;
              last_client_request_id: string | null;
              updated_at: string;
              user_id: string;
              wants_change: Database['public']['Enums']['weekly_change_answer'];
              week_start: string;
            };
            SetofOptions: {
              from: '*';
              to: 'weekly_reviews';
              isOneToOne: true;
              isSetofReturn: false;
            };
          };
      unblock_user: { Args: { p_target_user_id: string }; Returns: boolean };
      update_comment: { Args: { p_body: string; p_comment_id: string }; Returns: boolean };
      update_my_goal: {
        Args: {
          p_deadline_mode?: string;
          p_due_on?: string;
          p_flexible_period?: string;
          p_goal_id: string;
          p_target_value?: number;
          p_title: string;
          p_unit?: string;
          p_visibility?: string;
        };
        Returns: Json;
      };
      update_planned_session: {
        Args: {
          p_activity_type_id: string;
          p_expected_updated_at: string;
          p_intention_note?: string;
          p_planned_date?: string;
          p_planned_distance_meters?: number;
          p_planned_duration_minutes?: number;
          p_planned_time?: string;
          p_planned_week_start?: string;
          p_planning_precision: Database['public']['Enums']['planning_precision'];
          p_primary_reason_id?: number;
          p_reason_free_text?: string;
          p_secondary_reason_ids?: number[];
          p_session_id: string;
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_post: {
        Args: {
          p_body?: string;
          p_post_id: string;
          p_visibility?: Database['public']['Enums']['post_visibility'];
        };
        Returns: boolean;
      };
      update_prepared_session: {
        Args: {
          p_activity_type_id: string;
          p_expected_updated_at: string;
          p_intention_note?: string;
          p_plan_b_description?: string;
          p_planned_date?: string;
          p_planned_distance_meters?: number;
          p_planned_duration_minutes?: number;
          p_planned_moment?: string;
          p_planned_time?: string;
          p_planned_week_start?: string;
          p_planning_precision: Database['public']['Enums']['planning_precision'];
          p_primary_reason_id?: number;
          p_reason_free_text?: string;
          p_secondary_reason_ids?: number[];
          p_session_id: string;
        };
        Returns: {
          activity_type_id: string;
          actual_activity_type_id: string | null;
          actual_distance_meters: number | null;
          actual_duration_minutes: number | null;
          actual_started_at: string | null;
          client_request_id: string | null;
          company: Database['public']['Enums']['session_company'] | null;
          counterfactual_answer: string | null;
          counterfactual_saved: boolean;
          created_at: string;
          current_planning_state: Database['public']['Enums']['planning_state'];
          day_conditions: string[];
          id: string;
          intention_note: string | null;
          origin: Database['public']['Enums']['session_origin'];
          plan_b_description: string | null;
          planned_date: string | null;
          planned_distance_meters: number | null;
          planned_duration_minutes: number | null;
          planned_moment: string | null;
          planned_time: string | null;
          planned_week_start: string | null;
          planning_precision: Database['public']['Enums']['planning_precision'] | null;
          rescheduled_at: string | null;
          result_client_request_id: string | null;
          result_recorded_at: string | null;
          result_request_fingerprint: string | null;
          result_status: Database['public']['Enums']['session_result_status'] | null;
          updated_at: string;
          used_plan_b: boolean;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'sessions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      update_profile_settings: {
        Args: {
          p_current_situation: Database['public']['Enums']['current_situation'];
          p_display_name: string;
          p_goal_text: string;
          p_normal_sessions_per_week: number;
          p_realistic_min_sessions_per_week: number;
          p_review_day_of_week: number;
          p_review_time_local: string;
          p_social_handle: string;
          p_timezone: string;
          p_why_text: string;
        };
        Returns: {
          created_at: string;
          current_situation: Database['public']['Enums']['current_situation'];
          goal_text: string | null;
          normal_sessions_per_week: number;
          realistic_min_sessions_per_week: number;
          updated_at: string;
          user_id: string;
          why_text: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'practice_profiles';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      viewer_can_see_challenge: { Args: { p_challenge_id: string }; Returns: boolean };
      viewer_can_see_comment: { Args: { p_comment_id: string }; Returns: boolean };
      viewer_can_see_outing: { Args: { p_outing_id: string }; Returns: boolean };
      viewer_can_see_photo: { Args: { p_path: string }; Returns: boolean };
      viewer_can_see_post: { Args: { p_post_id: string }; Returns: boolean };
      withdraw_from_study: {
        Args: Record<PropertyKey, never>;
        Returns: {
          already_withdrawn: boolean;
          withdrawn_at: string;
        }[];
      };
      withdraw_my_body_metrics_consent: { Args: Record<PropertyKey, never>; Returns: Json };
    };
    Enums: {
      adjustment_type:
        'timing' | 'duration' | 'activity' | 'realistic_min' | 'normal_rhythm' | 'other';
      current_situation: 'starting' | 'restarting' | 'irregular' | 'stable' | 'other';
      friendship_status: 'pending' | 'accepted' | 'declined' | 'removed';
      notification_category:
        | 'session_reminder'
        | 'weekly_review_reminder'
        | 'encouragement_received'
        | 'support_request_received'
        | 'friendship_action';
      planning_event_type:
        'created' | 'rescheduled' | 'moved_to_unscheduled' | 'scheduled_from_unscheduled';
      planning_precision: 'datetime' | 'date' | 'week';
      planning_state: 'scheduled' | 'to_place' | 'none';
      post_visibility: 'friends' | 'close_friends' | 'private';
      practice_change_source: 'onboarding' | 'settings' | 'weekly_review' | 'trend_adjustment';
      reason_priority: 'primary' | 'secondary';
      session_company: 'solo' | 'duo' | 'group';
      session_origin: 'planned' | 'spontaneous';
      session_result_status:
        | 'completed_as_planned'
        | 'completed_adapted'
        | 'completed_spontaneous'
        | 'cancelled'
        | 'completed_plus'
        | 'rest_decision';
      sharing_audience: 'friend' | 'close_friend';
      sharing_permission_key:
        | 'completed_activity'
        | 'activity_type'
        | 'result_status'
        | 'planned_activity'
        | 'planned_day'
        | 'planned_exact_time'
        | 'duration_distance'
        | 'moved_cancelled'
        | 'goal_text'
        | 'feeling'
        | 'reasons';
      theme_preference: 'system' | 'light' | 'dark';
      trend_status:
        'new' | 'viewed' | 'relevant' | 'not_relevant' | 'unsure' | 'adjusted' | 'archived';
      trend_type: 'recurring_reason' | 'planning_context';
      weekly_change_answer: 'yes' | 'no' | 'unsure';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      adjustment_type: [
        'timing',
        'duration',
        'activity',
        'realistic_min',
        'normal_rhythm',
        'other',
      ],
      current_situation: ['starting', 'restarting', 'irregular', 'stable', 'other'],
      friendship_status: ['pending', 'accepted', 'declined', 'removed'],
      notification_category: [
        'session_reminder',
        'weekly_review_reminder',
        'encouragement_received',
        'support_request_received',
        'friendship_action',
      ],
      planning_event_type: [
        'created',
        'rescheduled',
        'moved_to_unscheduled',
        'scheduled_from_unscheduled',
      ],
      planning_precision: ['datetime', 'date', 'week'],
      planning_state: ['scheduled', 'to_place', 'none'],
      post_visibility: ['friends', 'close_friends', 'private'],
      practice_change_source: ['onboarding', 'settings', 'weekly_review', 'trend_adjustment'],
      reason_priority: ['primary', 'secondary'],
      session_company: ['solo', 'duo', 'group'],
      session_origin: ['planned', 'spontaneous'],
      session_result_status: [
        'completed_as_planned',
        'completed_adapted',
        'completed_spontaneous',
        'cancelled',
        'completed_plus',
        'rest_decision',
      ],
      sharing_audience: ['friend', 'close_friend'],
      sharing_permission_key: [
        'completed_activity',
        'activity_type',
        'result_status',
        'planned_activity',
        'planned_day',
        'planned_exact_time',
        'duration_distance',
        'moved_cancelled',
        'goal_text',
        'feeling',
        'reasons',
      ],
      theme_preference: ['system', 'light', 'dark'],
      trend_status: ['new', 'viewed', 'relevant', 'not_relevant', 'unsure', 'adjusted', 'archived'],
      trend_type: ['recurring_reason', 'planning_context'],
      weekly_change_answer: ['yes', 'no', 'unsure'],
    },
  },
} as const;
