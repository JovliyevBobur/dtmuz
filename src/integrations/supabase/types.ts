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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          created_at: string
          id: string
          processed_at: string | null
          processed_by: string | null
          reason: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          is_active: boolean
          level: string
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          level?: string
          starts_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          level?: string
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      answer_keys: {
        Row: {
          correct_option_key: string
          created_at: string
          id: string
          question_id: string
          source_file_id: string | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          correct_option_key: string
          created_at?: string
          id?: string
          question_id: string
          source_file_id?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          correct_option_key?: string
          created_at?: string
          id?: string
          question_id?: string
          source_file_id?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "answer_keys_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answer_keys_source_file_id_fkey"
            columns: ["source_file_id"]
            isOneToOne: false
            referencedRelation: "source_files"
            referencedColumns: ["id"]
          },
        ]
      }
      answer_options: {
        Row: {
          body: string
          id: string
          image_path: string | null
          option_key: string
          question_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          body?: string
          id?: string
          image_path?: string | null
          option_key: string
          question_id: string
          sort_order?: number
        }
        Update: {
          body?: string
          id?: string
          image_path?: string | null
          option_key?: string
          question_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "answer_options_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      attempt_questions: {
        Row: {
          attempt_id: string
          block_type: Database["public"]["Enums"]["block_type"]
          position: number
          question_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          block_type: Database["public"]["Enums"]["block_type"]
          position: number
          question_id: string
        }
        Update: {
          attempt_id?: string
          block_type?: Database["public"]["Enums"]["block_type"]
          position?: number
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attempt_questions_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempt_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      attempt_test_assignments: {
        Row: {
          attempt_id: string
          block_type: Database["public"]["Enums"]["block_type"]
          created_at: string
          id: string
          sort_order: number
          subject_id: string
          test_set_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          block_type: Database["public"]["Enums"]["block_type"]
          created_at?: string
          id?: string
          sort_order?: number
          subject_id: string
          test_set_id: string
        }
        Update: {
          attempt_id?: string
          block_type?: Database["public"]["Enums"]["block_type"]
          created_at?: string
          id?: string
          sort_order?: number
          subject_id?: string
          test_set_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attempt_test_assignments_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempt_test_assignments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempt_test_assignments_test_set_id_fkey"
            columns: ["test_set_id"]
            isOneToOne: false
            referencedRelation: "test_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          safe_metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          safe_metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          safe_metadata?: NonNullable<Json>
        }
        Relationships: []
      }
      exam_attempts: {
        Row: {
          correct_count: number | null
          created_at: string
          duration_seconds: number | null
          expires_at: string
          id: string
          incorrect_count: number | null
          main_subject_1_id: string
          main_subject_2_id: string
          max_score: number
          percentage: number | null
          started_at: string
          status: Database["public"]["Enums"]["attempt_status"]
          submitted_at: string | null
          total_score: number | null
          unanswered_count: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correct_count?: number | null
          created_at?: string
          duration_seconds?: number | null
          expires_at: string
          id?: string
          incorrect_count?: number | null
          main_subject_1_id: string
          main_subject_2_id: string
          max_score?: number
          percentage?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          submitted_at?: string | null
          total_score?: number | null
          unanswered_count?: number | null
          user_id: string
        }
        Update: {
          correct_count?: number | null
          created_at?: string
          duration_seconds?: number | null
          expires_at?: string
          id?: string
          incorrect_count?: number | null
          main_subject_1_id?: string
          main_subject_2_id?: string
          max_score?: number
          percentage?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          submitted_at?: string | null
          total_score?: number | null
          unanswered_count?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_main_subject_1_id_fkey"
            columns: ["main_subject_1_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_attempts_main_subject_2_id_fkey"
            columns: ["main_subject_2_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_events: {
        Row: {
          attempt_id: string
          created_at: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          attempt_id?: string
          created_at?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "exam_events_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_results: {
        Row: {
          attempt_id: string
          compulsory_correct: number
          compulsory_score: number
          computed_at: string
          correct_count: number
          id: string
          incorrect_count: number
          main1_correct: number
          main1_score: number
          main2_correct: number
          main2_score: number
          percentage: number
          total_score: number
          unanswered_count: number
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          compulsory_correct: number
          compulsory_score: number
          computed_at?: string
          correct_count: number
          id?: string
          incorrect_count: number
          main1_correct: number
          main1_score: number
          main2_correct: number
          main2_score: number
          percentage: number
          total_score: number
          unanswered_count: number
        }
        Update: {
          attempt_id?: string
          compulsory_correct?: number
          compulsory_score?: number
          computed_at?: string
          correct_count?: number
          id?: string
          incorrect_count?: number
          main1_correct?: number
          main1_score?: number
          main2_correct?: number
          main2_score?: number
          percentage?: number
          total_score?: number
          unanswered_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_results_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: true
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          blocked_at: string | null
          created_at: string
          full_name: string
          id: string
          is_blocked: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          blocked_at?: string | null
          created_at?: string
          full_name?: string
          id: string
          is_blocked?: boolean
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          blocked_at?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_blocked?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      questions: {
        Row: {
          body: string
          confidence: number | null
          created_at: string
          explanation: string | null
          id: string
          image_path: string | null
          question_number: number
          review_status: Database["public"]["Enums"]["question_review_status"]
          source_page: number | null
          test_set_id: string
          topic_tag: string | null
          updated_at: string
          warnings: string[]
        }
        ComputedFields: never
        Insert: {
          body?: string
          confidence?: number | null
          created_at?: string
          explanation?: string | null
          id?: string
          image_path?: string | null
          question_number: number
          review_status?: Database["public"]["Enums"]["question_review_status"]
          source_page?: number | null
          test_set_id: string
          topic_tag?: string | null
          updated_at?: string
          warnings?: string[]
        }
        Update: {
          body?: string
          confidence?: number | null
          created_at?: string
          explanation?: string | null
          id?: string
          image_path?: string | null
          question_number?: number
          review_status?: Database["public"]["Enums"]["question_review_status"]
          source_page?: number | null
          test_set_id?: string
          topic_tag?: string | null
          updated_at?: string
          warnings?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "questions_test_set_id_fkey"
            columns: ["test_set_id"]
            isOneToOne: false
            referencedRelation: "test_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          bucket: string
          hits: number
          user_id: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          hits?: number
          user_id: string
          window_start: string
        }
        Update: {
          bucket?: string
          hits?: number
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          created_at: string
          id: string
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          id?: string
          permission_key?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      source_files: {
        Row: {
          created_at: string
          extraction_method: string | null
          file_size: number
          file_type: Database["public"]["Enums"]["source_file_type"]
          id: string
          mime_type: string
          original_name: string
          page_count: number | null
          processing_error: string | null
          processing_status: string
          storage_path: string
          test_set_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extraction_method?: string | null
          file_size: number
          file_type: Database["public"]["Enums"]["source_file_type"]
          id?: string
          mime_type: string
          original_name?: string
          page_count?: number | null
          processing_error?: string | null
          processing_status?: string
          storage_path: string
          test_set_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          extraction_method?: string | null
          file_size?: number
          file_type?: Database["public"]["Enums"]["source_file_type"]
          id?: string
          mime_type?: string
          original_name?: string
          page_count?: number | null
          processing_error?: string | null
          processing_status?: string
          storage_path?: string
          test_set_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "source_files_test_set_id_fkey"
            columns: ["test_set_id"]
            isOneToOne: false
            referencedRelation: "test_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_subject_scopes: {
        Row: {
          created_at: string
          id: string
          subject_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          subject_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          subject_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_subject_scopes_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          category: Database["public"]["Enums"]["subject_category"]
          compulsory_question_count: number
          created_at: string
          description: string
          icon_key: string
          id: string
          image_path: string | null
          is_active: boolean
          is_archived: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["subject_category"]
          compulsory_question_count?: number
          created_at?: string
          description?: string
          icon_key?: string
          id?: string
          image_path?: string | null
          is_active?: boolean
          is_archived?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["subject_category"]
          compulsory_question_count?: number
          created_at?: string
          description?: string
          icon_key?: string
          id?: string
          image_path?: string | null
          is_active?: boolean
          is_archived?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      super_admin_allowlist: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      test_sets: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          description: string
          difficulty: string
          id: string
          parse_report: NonNullable<Json>
          question_count: number
          status: Database["public"]["Enums"]["test_set_status"]
          subject_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          difficulty?: string
          id?: string
          parse_report?: NonNullable<Json>
          question_count?: number
          status?: Database["public"]["Enums"]["test_set_status"]
          subject_id: string
          title: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          difficulty?: string
          id?: string
          parse_report?: NonNullable<Json>
          question_count?: number
          status?: Database["public"]["Enums"]["test_set_status"]
          subject_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_sets_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_answers: {
        Row: {
          attempt_id: string
          id: string
          is_marked_for_review: boolean
          question_id: string
          saved_at: string
          selected_option_key: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          id?: string
          is_marked_for_review?: boolean
          question_id: string
          saved_at?: string
          selected_option_key?: string | null
        }
        Update: {
          attempt_id?: string
          id?: string
          is_marked_for_review?: boolean
          question_id?: string
          saved_at?: string
          selected_option_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reports: {
        Row: {
          attempt_id: string | null
          category: string
          created_at: string
          handled_at: string | null
          handled_by: string | null
          id: string
          message: string
          question_id: string | null
          staff_note: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id?: string | null
          category?: string
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          message: string
          question_id?: string | null
          staff_note?: string | null
          status?: string
          user_id: string
        }
        Update: {
          attempt_id?: string | null
          category?: string
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          message?: string
          question_id?: string | null
          staff_note?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_reports_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_reports_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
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
      _finalize_attempt: {
        Args: {
          p_attempt: string
          p_status: Database["public"]["Enums"]["attempt_status"]
        }
        Returns: undefined
      }
      _finalize_expired_for_user: {
        Args: { p_uid: string }
        Returns: undefined
      }
      _pick_test_set: {
        Args: { p_count: number; p_subject: string; p_uid: string }
        Returns: string
      }
      _validate_test_set: { Args: { p_set: string }; Returns: Json }
      admin_assign_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user: string
        }
        Returns: undefined
      }
      admin_attempts_report: {
        Args: {
          p_from?: string
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_status?: Database["public"]["Enums"]["attempt_status"]
          p_subject?: string
          p_to?: string
        }
        Returns: Json
      }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_find_user_by_email: { Args: { p_email: string }; Returns: Json }
      admin_list_staff: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_list_users: {
        Args: {
          p_blocked?: boolean
          p_limit?: number
          p_offset?: number
          p_role?: Database["public"]["Enums"]["app_role"]
          p_search?: string
        }
        Returns: Json
      }
      admin_revoke_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user: string
        }
        Returns: undefined
      }
      admin_set_role_permission: {
        Args: {
          p_enabled: boolean
          p_permission: string
          p_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: undefined
      }
      admin_set_user_blocked: {
        Args: { p_blocked: boolean; p_user: string }
        Returns: undefined
      }
      admin_subject_report: {
        Args: { p_from?: string; p_to?: string }
        Returns: Json
      }
      auto_submit_expired_attempts: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      bulk_import_test_questions: {
        Args: {
          p_questions: Json
          p_subject: string
          p_test_set?: string
          p_title: string
        }
        Returns: string
      }
      can_access_subject: {
        Args: { _subject_id: string; _user_id: string }
        Returns: boolean
      }
      can_on_test_set: {
        Args: { _perm: string; _test_set_id: string; _user_id: string }
        Returns: boolean
      }
      can_read_question_asset: { Args: { p_path: string }; Returns: boolean }
      compute_score: {
        Args: { a: number; b: number; m: number }
        Returns: number
      }
      exam_heartbeat: { Args: { p_attempt: string }; Returns: Json }
      exam_readiness: { Args: Record<PropertyKey, never>; Returns: Json }
      expected_question_count: { Args: { p_subject: string }; Returns: number }
      get_exam_result: { Args: { p_attempt: string }; Returns: Json }
      get_exam_session: { Args: { p_attempt: string }; Returns: Json }
      has_permission: {
        Args: { _perm: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      log_audit: {
        Args: {
          p_action: string
          p_entity_id: string
          p_entity_type: string
          p_meta?: Json
        }
        Returns: undefined
      }
      log_exam_event: {
        Args: { p_attempt: string; p_meta?: Json; p_type: string }
        Returns: undefined
      }
      public_subject_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      question_stats: { Args: { p_set: string }; Returns: Json }
      save_exam_answer: {
        Args: { p_attempt: string; p_option: string; p_question: string }
        Returns: Json
      }
      start_exam: {
        Args: { p_main_1: string; p_main_2: string }
        Returns: Json
      }
      submit_exam: { Args: { p_attempt: string }; Returns: Json }
      test_set_usage: { Args: { p_set: string }; Returns: number }
      toggle_review_flag: {
        Args: { p_attempt: string; p_flag: boolean; p_question: string }
        Returns: Json
      }
      validate_test_set: { Args: { p_set: string }; Returns: Json }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "moderator" | "teacher" | "user"
      attempt_status:
        | "in_progress"
        | "submitted"
        | "auto_submitted"
        | "expired"
        | "cancelled"
      block_type: "main_1" | "main_2" | "compulsory"
      question_review_status: "draft" | "needs_review" | "approved"
      source_file_type:
        | "questions_pdf"
        | "answer_key_pdf"
        | "question_image"
        | "other"
      subject_category: "main" | "compulsory"
      test_set_status:
        | "draft"
        | "processing"
        | "needs_review"
        | "approved"
        | "active"
        | "inactive"
        | "archived"
        | "failed"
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
      app_role: ["super_admin", "admin", "moderator", "teacher", "user"],
      attempt_status: [
        "in_progress",
        "submitted",
        "auto_submitted",
        "expired",
        "cancelled",
      ],
      block_type: ["main_1", "main_2", "compulsory"],
      question_review_status: ["draft", "needs_review", "approved"],
      source_file_type: [
        "questions_pdf",
        "answer_key_pdf",
        "question_image",
        "other",
      ],
      subject_category: ["main", "compulsory"],
      test_set_status: [
        "draft",
        "processing",
        "needs_review",
        "approved",
        "active",
        "inactive",
        "archived",
        "failed",
      ],
    },
  },
} as const
