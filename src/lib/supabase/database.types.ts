export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          role?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      patient_uploads: {
        Row: {
          id: string;
          user_id: string;
          file_name: string;
          patient_mrn: string | null;
          patient_name: string | null;
          drive_file_name: string | null;
          category: string;
          status: string;
          file_type: string;
          size_bytes: number | null;
          storage_path: string | null;
          google_drive_file_id: string | null;
          drive_sync_status: string;
          drive_sync_error: string | null;
          ai_status: string;
          ai_error: string | null;
          ai_started_at: string | null;
          ai_completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          file_name: string;
          patient_mrn?: string | null;
          patient_name?: string | null;
          drive_file_name?: string | null;
          category: string;
          status?: string;
          file_type: string;
          size_bytes?: number | null;
          storage_path?: string | null;
          google_drive_file_id?: string | null;
          drive_sync_status?: string;
          drive_sync_error?: string | null;
          ai_status?: string;
          ai_error?: string | null;
          ai_started_at?: string | null;
          ai_completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          status?: string;
          patient_mrn?: string | null;
          patient_name?: string | null;
          drive_file_name?: string | null;
          storage_path?: string | null;
          google_drive_file_id?: string | null;
          drive_sync_status?: string;
          drive_sync_error?: string | null;
          ai_status?: string;
          ai_error?: string | null;
          ai_started_at?: string | null;
          ai_completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      pathology_uploads: {
        Row: {
          id: string;
          user_id: string;
          file_name: string;
          patient_mrn: string | null;
          patient_name: string | null;
          drive_file_name: string | null;
          status: string;
          file_type: string;
          size_bytes: number | null;
          storage_path: string | null;
          google_drive_file_id: string | null;
          drive_sync_status: string;
          drive_sync_error: string | null;
          ai_status: string;
          ai_error: string | null;
          ai_started_at: string | null;
          ai_completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          file_name: string;
          patient_mrn?: string | null;
          patient_name?: string | null;
          drive_file_name?: string | null;
          status?: string;
          file_type: string;
          size_bytes?: number | null;
          storage_path?: string | null;
          google_drive_file_id?: string | null;
          drive_sync_status?: string;
          drive_sync_error?: string | null;
          ai_status?: string;
          ai_error?: string | null;
          ai_started_at?: string | null;
          ai_completed_at?: string | null;
        };
        Update: {
          patient_mrn?: string | null;
          patient_name?: string | null;
          drive_file_name?: string | null;
          status?: string;
          storage_path?: string | null;
          google_drive_file_id?: string | null;
          drive_sync_status?: string;
          drive_sync_error?: string | null;
          ai_status?: string;
          ai_error?: string | null;
          ai_started_at?: string | null;
          ai_completed_at?: string | null;
        };
        Relationships: [];
      };
      equipment_articles: {
        Row: {
          article_number: string;
          description: string;
          created_at: string;
        };
        Insert: {
          article_number: string;
          description: string;
          created_at?: string;
        };
        Update: {
          description?: string;
        };
        Relationships: [];
      };
      equipment_uploads: {
        Row: {
          id: string;
          user_id: string;
          file_name: string;
          article_number: string;
          description: string;
          drive_file_name: string | null;
          status: string;
          file_type: string;
          size_bytes: number | null;
          storage_path: string | null;
          google_drive_file_id: string | null;
          drive_sync_status: string;
          drive_sync_error: string | null;
          ai_status: string;
          ai_error: string | null;
          ai_started_at: string | null;
          ai_completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          file_name: string;
          article_number: string;
          description: string;
          drive_file_name?: string | null;
          status?: string;
          file_type: string;
          size_bytes?: number | null;
          storage_path?: string | null;
          google_drive_file_id?: string | null;
          drive_sync_status?: string;
          drive_sync_error?: string | null;
          ai_status?: string;
          ai_error?: string | null;
          ai_started_at?: string | null;
          ai_completed_at?: string | null;
        };
        Update: {
          article_number?: string;
          description?: string;
          drive_file_name?: string | null;
          status?: string;
          storage_path?: string | null;
          google_drive_file_id?: string | null;
          drive_sync_status?: string;
          drive_sync_error?: string | null;
          ai_status?: string;
          ai_error?: string | null;
          ai_started_at?: string | null;
          ai_completed_at?: string | null;
        };
        Relationships: [];
      };
      equipment_registry: {
        Row: {
          id: string;
          user_id: string;
          article_number: string;
          description: string;
          source_document_id: string | null;
          source_file_name: string;
          source_file_type: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          article_number: string;
          description: string;
          source_document_id?: string | null;
          source_file_name: string;
          source_file_type: string;
        };
        Update: Partial<Database["public"]["Tables"]["equipment_registry"]["Insert"]>;
        Relationships: [];
      };
      ot_note_submissions: {
        Row: {
          blood_loss_estimate: string | null;
          catheter_placed: string | null;
          id: string;
          implants: string | null;
          user_id: string;
          post_or_instruction: string | null;
          pre_or_diagnosis: string | null;
          patient_name: string;
          patient_mrn: string;
          procedure_name: string;
          complications_if_any: string | null;
          surgeon_name: string;
          surgeon_email_id: string | null;
          specimen_sent: string | null;
          surgery_details: string | null;
          surgery_date: string;
          or_room: string;
          clinical_notes: string;
          n8n_status: string;
          n8n_error: string | null;
          created_at: string;
        };
        Insert: {
          blood_loss_estimate?: string | null;
          catheter_placed?: string | null;
          id?: string;
          implants?: string | null;
          user_id: string;
          post_or_instruction?: string | null;
          pre_or_diagnosis?: string | null;
          patient_name: string;
          patient_mrn: string;
          procedure_name: string;
          complications_if_any?: string | null;
          surgeon_name: string;
          surgeon_email_id?: string | null;
          specimen_sent?: string | null;
          surgery_details?: string | null;
          surgery_date: string;
          or_room: string;
          clinical_notes: string;
          n8n_status?: string;
          n8n_error?: string | null;
          created_at?: string;
        };
        Update: {
          blood_loss_estimate?: string | null;
          catheter_placed?: string | null;
          complications_if_any?: string | null;
          implants?: string | null;
          n8n_status?: string;
          n8n_error?: string | null;
          post_or_instruction?: string | null;
          pre_or_diagnosis?: string | null;
          specimen_sent?: string | null;
          surgeon_email_id?: string | null;
          surgery_details?: string | null;
        };
        Relationships: [];
      };
      pathology_registry: {
        Row: {
          id: string;
          user_id: string;
          mrn: string;
          full_name: string;
          age: number;
          sex: string;
          blood_type: string;
          department: string;
          clinical_status: string;
          source_document_id: string | null;
          source_file_name: string;
          source_file_type: string;
          diagnosis: string | null;
          procedure: string | null;
          attending_surgeon: string | null;
          scheduled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          mrn: string;
          full_name: string;
          age: number;
          sex: string;
          blood_type: string;
          department: string;
          clinical_status: string;
          source_document_id?: string | null;
          source_file_name: string;
          source_file_type: string;
          diagnosis?: string | null;
          procedure?: string | null;
          attending_surgeon?: string | null;
          scheduled_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["pathology_registry"]["Insert"]>;
        Relationships: [];
      };
      patient_registry: {
        Row: {
          id: string;
          user_id: string;
          mrn: string;
          full_name: string;
          age: number;
          sex: string;
          blood_type: string;
          department: string;
          clinical_status: string;
          source_document_id: string | null;
          source_file_name: string;
          source_file_type: string;
          diagnosis: string | null;
          procedure: string | null;
          attending_surgeon: string | null;
          scheduled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          mrn: string;
          full_name: string;
          age: number;
          sex: string;
          blood_type: string;
          department: string;
          clinical_status: string;
          source_document_id?: string | null;
          source_file_name: string;
          source_file_type: string;
          diagnosis?: string | null;
          procedure?: string | null;
          attending_surgeon?: string | null;
          scheduled_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["patient_registry"]["Insert"]>;
        Relationships: [];
      };
      activity_events: {
        Row: {
          id: string;
          user_id: string;
          event_label: string;
          context: string | null;
          status: string;
          show_ai_icon: boolean;
          patient_registry_id: string | null;
          patient_upload_id: string | null;
          metadata: Json;
          occurred_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          event_label: string;
          context?: string | null;
          status?: string;
          show_ai_icon?: boolean;
          patient_registry_id?: string | null;
          patient_upload_id?: string | null;
          metadata?: Json;
          occurred_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["activity_events"]["Insert"]>;
        Relationships: [];
      };
      ai_workflow_insights: {
        Row: {
          id: string;
          user_id: string;
          patient_registry_id: string | null;
          patient_mrn: string | null;
          patient_name: string;
          summary: string;
          confidence_score: number | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          patient_registry_id?: string | null;
          patient_mrn?: string | null;
          patient_name: string;
          summary: string;
          confidence_score?: number | null;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["ai_workflow_insights"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
