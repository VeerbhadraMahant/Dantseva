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
      care_events: {
        Row: {
          case_id: string
          clinic_id: string
          completed_at: string | null
          created_at: string
          document_id: string | null
          due_from: string
          due_to: string
          id: string
          kind: string
          name: string
          patient_id: string
          skipped_reason: string | null
          template_item_id: string | null
        }
        ComputedFields: never
        Insert: {
          case_id: string
          clinic_id: string
          completed_at?: string | null
          created_at?: string
          document_id?: string | null
          due_from: string
          due_to: string
          id?: string
          kind: string
          name: string
          patient_id: string
          skipped_reason?: string | null
          template_item_id?: string | null
        }
        Update: {
          case_id?: string
          clinic_id?: string
          completed_at?: string | null
          created_at?: string
          document_id?: string | null
          due_from?: string
          due_to?: string
          id?: string
          kind?: string
          name?: string
          patient_id?: string
          skipped_reason?: string | null
          template_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_events_case_id_patient_id_fkey"
            columns: ["case_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "patient_id"]
          },
          {
            foreignKeyName: "care_events_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_events_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "care_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_events_template_item_id_fkey"
            columns: ["template_item_id"]
            isOneToOne: false
            referencedRelation: "schedule_template_items"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          aligner_brand: string | null
          aligner_total_trays: number | null
          angle_class: string | null
          appliance_type: string
          clinic_id: string
          closed_date: string | null
          consultation_date: string | null
          created_at: string
          created_by: string | null
          debond_date: string | null
          discontinued_reason: string | null
          estimated_months: number | null
          extractions: string[]
          id: string
          overbite_mm: number | null
          overjet_mm: number | null
          patient_id: string
          phase: string
          plan_notes: string | null
          problem_notes: string | null
          problems: string[]
          recall_weeks: number
          retainer_lower: string | null
          retainer_upper: string | null
          retention_instructions: string | null
          specialty: string
          start_date: string | null
          teeth: number[]
          treatment: string
          tray_change_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aligner_brand?: string | null
          aligner_total_trays?: number | null
          angle_class?: string | null
          appliance_type: string
          clinic_id: string
          closed_date?: string | null
          consultation_date?: string | null
          created_at?: string
          created_by?: string | null
          debond_date?: string | null
          discontinued_reason?: string | null
          estimated_months?: number | null
          extractions?: string[]
          id?: string
          overbite_mm?: number | null
          overjet_mm?: number | null
          patient_id: string
          phase?: string
          plan_notes?: string | null
          problem_notes?: string | null
          problems?: string[]
          recall_weeks?: number
          retainer_lower?: string | null
          retainer_upper?: string | null
          retention_instructions?: string | null
          specialty?: string
          start_date?: string | null
          teeth?: number[]
          treatment?: string
          tray_change_days?: number
          updated_at?: string
        }
        Update: {
          aligner_brand?: string | null
          aligner_total_trays?: number | null
          angle_class?: string | null
          appliance_type?: string
          clinic_id?: string
          closed_date?: string | null
          consultation_date?: string | null
          created_at?: string
          created_by?: string | null
          debond_date?: string | null
          discontinued_reason?: string | null
          estimated_months?: number | null
          extractions?: string[]
          id?: string
          overbite_mm?: number | null
          overjet_mm?: number | null
          patient_id?: string
          phase?: string
          plan_notes?: string | null
          problem_notes?: string | null
          problems?: string[]
          recall_weeks?: number
          retainer_lower?: string | null
          retainer_upper?: string | null
          retention_instructions?: string | null
          specialty?: string
          start_date?: string | null
          teeth?: number[]
          treatment?: string
          tray_change_days?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cases_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "cases_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      clinics: {
        Row: {
          appliance_options: string[]
          disabled_treatments: string[]
          city: string | null
          created_at: string
          id: string
          message_templates: NonNullable<Json>
          name: string
          phone: string | null
          risk_at_risk_days: number
          risk_lost_days: number
          waiting_start_days: number
          wire_options: string[]
        }
        ComputedFields: never
        Insert: {
          appliance_options?: string[]
          disabled_treatments?: string[]
          city?: string | null
          created_at?: string
          id?: string
          message_templates?: NonNullable<Json>
          name: string
          phone?: string | null
          risk_at_risk_days?: number
          risk_lost_days?: number
          waiting_start_days?: number
          wire_options?: string[]
        }
        Update: {
          appliance_options?: string[]
          disabled_treatments?: string[]
          city?: string | null
          created_at?: string
          id?: string
          message_templates?: NonNullable<Json>
          name?: string
          phone?: string | null
          risk_at_risk_days?: number
          risk_lost_days?: number
          waiting_start_days?: number
          wire_options?: string[]
        }
        Relationships: []
      }
      consents: {
        Row: {
          clinic_id: string
          created_at: string
          document_id: string | null
          given_by: string
          given_by_name: string | null
          given_on: string
          id: string
          patient_id: string
          purpose: string
          recorded_by: string | null
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          created_at?: string
          document_id?: string | null
          given_by: string
          given_by_name?: string | null
          given_on: string
          id?: string
          patient_id: string
          purpose: string
          recorded_by?: string | null
        }
        Update: {
          clinic_id?: string
          created_at?: string
          document_id?: string | null
          given_by?: string
          given_by_name?: string | null
          given_on?: string
          id?: string
          patient_id?: string
          purpose?: string
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consents_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "consents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consents_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_log: {
        Row: {
          channel: string
          client_request_id: string | null
          clinic_id: string
          created_at: string
          created_by: string | null
          follow_up_date: string | null
          id: string
          notes: string | null
          outcome: string
          patient_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          client_request_id?: string | null
          clinic_id: string
          created_at?: string
          created_by?: string | null
          follow_up_date?: string | null
          id?: string
          notes?: string | null
          outcome: string
          patient_id: string
          reason?: string | null
        }
        Update: {
          channel?: string
          client_request_id?: string | null
          clinic_id?: string
          created_at?: string
          created_by?: string | null
          follow_up_date?: string | null
          id?: string
          notes?: string | null
          outcome?: string
          patient_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_log_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_log_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_log_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "contact_log_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      document_cleanup: {
        Row: {
          clinic_id: string
          created_at: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          created_at?: string
          storage_path: string
        }
        Update: {
          clinic_id?: string
          created_at?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_cleanup_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          care_event_id: string | null
          clinic_id: string
          created_at: string
          created_by: string | null
          doc_date: string | null
          doc_type: string
          id: string
          ocr_pages: Json | null
          ocr_reviewed_at: string | null
          ocr_reviewed_by: string | null
          ocr_status: string
          ocr_text: string | null
          patient_id: string | null
          search: unknown
          source: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          care_event_id?: string | null
          clinic_id: string
          created_at?: string
          created_by?: string | null
          doc_date?: string | null
          doc_type: string
          id?: string
          ocr_pages?: Json | null
          ocr_reviewed_at?: string | null
          ocr_reviewed_by?: string | null
          ocr_status?: string
          ocr_text?: string | null
          patient_id?: string | null
          search?: never
          source: string
          storage_path: string
        }
        Update: {
          care_event_id?: string | null
          clinic_id?: string
          created_at?: string
          created_by?: string | null
          doc_date?: string | null
          doc_type?: string
          id?: string
          ocr_pages?: Json | null
          ocr_reviewed_at?: string | null
          ocr_reviewed_by?: string | null
          ocr_status?: string
          ocr_text?: string | null
          patient_id?: string | null
          search?: never
          source?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_care_event_id_fkey"
            columns: ["care_event_id"]
            isOneToOne: false
            referencedRelation: "care_event_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_care_event_id_fkey"
            columns: ["care_event_id"]
            isOneToOne: false
            referencedRelation: "care_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_ocr_reviewed_by_fkey"
            columns: ["ocr_reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "documents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          alt_phone: string | null
          clinic_id: string
          clinic_patient_no: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          guardian_name: string | null
          guardian_phone: string | null
          guardian_phone_digits: string | null
          guardian_relation: string | null
          id: string
          name: string
          person_id: string
          phone: string | null
          phone_digits: string | null
          referred_by: string | null
          sex: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          alt_phone?: string | null
          clinic_id: string
          clinic_patient_no?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          guardian_phone_digits?: never
          guardian_relation?: string | null
          id?: string
          name: string
          person_id?: string
          phone?: string | null
          phone_digits?: never
          referred_by?: string | null
          sex?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          alt_phone?: string | null
          clinic_id?: string
          clinic_patient_no?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          guardian_phone_digits?: never
          guardian_relation?: string | null
          id?: string
          name?: string
          person_id?: string
          phone?: string | null
          phone_digits?: never
          referred_by?: string | null
          sex?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patients_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          clinic_id: string
          created_at: string
          degree: string | null
          full_name: string
          id: string
          role: string
          years_of_experience: number | null
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          created_at?: string
          degree?: string | null
          full_name: string
          id: string
          role: string
          years_of_experience?: number | null
        }
        Update: {
          clinic_id?: string
          created_at?: string
          degree?: string | null
          full_name?: string
          id?: string
          role?: string
          years_of_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_template_items: {
        Row: {
          anchor: string
          code: string
          id: string
          is_critical: boolean
          kind: string
          name: string
          offset_end_days: number
          offset_start_days: number
          sort_order: number
          template_id: string
        }
        ComputedFields: never
        Insert: {
          anchor: string
          code: string
          id?: string
          is_critical?: boolean
          kind: string
          name: string
          offset_end_days: number
          offset_start_days: number
          sort_order?: number
          template_id: string
        }
        Update: {
          anchor?: string
          code?: string
          id?: string
          is_critical?: boolean
          kind?: string
          name?: string
          offset_end_days?: number
          offset_start_days?: number
          sort_order?: number
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "schedule_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_templates: {
        Row: {
          clinic_id: string
          created_at: string
          id: string
          is_default: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
        }
        Update: {
          clinic_id?: string
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_templates_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          aligner_tray: number | null
          brackets_rebonded: string[]
          case_id: string
          client_request_id: string | null
          clinic_id: string
          compliance: string | null
          created_at: string
          created_by: string | null
          elastics: string | null
          id: string
          lower_wire: string | null
          next_visit_date: string | null
          notes: string | null
          oral_hygiene: string | null
          patient_id: string
          trays_given_through: number | null
          upper_wire: string | null
          visit_date: string
          visit_type: string
        }
        ComputedFields: never
        Insert: {
          aligner_tray?: number | null
          brackets_rebonded?: string[]
          case_id: string
          client_request_id?: string | null
          clinic_id: string
          compliance?: string | null
          created_at?: string
          created_by?: string | null
          elastics?: string | null
          id?: string
          lower_wire?: string | null
          next_visit_date?: string | null
          notes?: string | null
          oral_hygiene?: string | null
          patient_id: string
          trays_given_through?: number | null
          upper_wire?: string | null
          visit_date?: string
          visit_type: string
        }
        Update: {
          aligner_tray?: number | null
          brackets_rebonded?: string[]
          case_id?: string
          client_request_id?: string | null
          clinic_id?: string
          compliance?: string | null
          created_at?: string
          created_by?: string | null
          elastics?: string | null
          id?: string
          lower_wire?: string | null
          next_visit_date?: string | null
          notes?: string | null
          oral_hygiene?: string | null
          patient_id?: string
          trays_given_through?: number | null
          upper_wire?: string | null
          visit_date?: string
          visit_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_case_id_patient_id_fkey"
            columns: ["case_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "patient_id"]
          },
          {
            foreignKeyName: "visits_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      care_event_status: {
        Row: {
          case_id: string | null
          clinic_id: string | null
          completed_at: string | null
          created_at: string | null
          document_id: string | null
          due_from: string | null
          due_to: string | null
          id: string | null
          kind: string | null
          name: string | null
          patient_id: string | null
          skipped_reason: string | null
          status: string | null
          template_item_id: string | null
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          clinic_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          document_id?: string | null
          due_from?: string | null
          due_to?: string | null
          id?: string | null
          kind?: string | null
          name?: string | null
          patient_id?: string | null
          skipped_reason?: string | null
          status?: never
          template_item_id?: string | null
        }
        Update: {
          case_id?: string | null
          clinic_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          document_id?: string | null
          due_from?: string | null
          due_to?: string | null
          id?: string | null
          kind?: string | null
          name?: string | null
          patient_id?: string | null
          skipped_reason?: string | null
          status?: never
          template_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "care_events_case_id_patient_id_fkey"
            columns: ["case_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "patient_id"]
          },
          {
            foreignKeyName: "care_events_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_events_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "care_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_events_template_item_id_fkey"
            columns: ["template_item_id"]
            isOneToOne: false
            referencedRelation: "schedule_template_items"
            referencedColumns: ["id"]
          },
        ]
      }
      latest_visits: {
        Row: {
          aligner_tray: number | null
          brackets_rebonded: string[] | null
          case_id: string | null
          clinic_id: string | null
          compliance: string | null
          created_at: string | null
          created_by: string | null
          elastics: string | null
          id: string | null
          lower_wire: string | null
          next_visit_date: string | null
          notes: string | null
          oral_hygiene: string | null
          patient_id: string | null
          trays_given_through: number | null
          upper_wire: string | null
          visit_date: string | null
          visit_type: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "visits_case_id_patient_id_fkey"
            columns: ["case_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id", "patient_id"]
          },
          {
            foreignKeyName: "visits_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_contact_summary: {
        Row: {
          attempts_30d: number | null
          clinic_id: string | null
          last_channel: string | null
          last_contact_at: string | null
          last_outcome: string | null
          patient_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "contact_log_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_log_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patient_followup_risk"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "contact_log_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      case_followup_risk: {
        Row: {
          case_id: string | null
          clinic_id: string | null
          next_visit_date: string | null
          no_answer_streak: number | null
          patient_id: string | null
          patient_status: string | null
          phase: string | null
          risk: string | null
          row_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "patients_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_followup_risk: {
        Row: {
          case_id: string | null
          clinic_id: string | null
          next_visit_date: string | null
          no_answer_streak: number | null
          patient_id: string | null
          patient_status: string | null
          phase: string | null
          risk: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "patients_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      assign_document_atomic: {
        Args: {
          p_care_event_id: string
          p_doc_date: string
          p_doc_type: string
          p_document_id: string
          p_patient_id: string
        }
        Returns: undefined
      }
      create_clinic_and_profile: {
        Args: { clinic_name: string; doctor_full_name: string }
        Returns: string
      }
      create_patient_with_case: {
        Args: { p_care_events: Json; p_case: Json; p_patient: Json }
        Returns: string
      }
      delete_document_queued: {
        Args: { p_document_id: string }
        Returns: string
      }
      open_case: {
        Args: { p_care_events: Json; p_case: Json; p_patient_id: string }
        Returns: string
      }
      record_visit: {
        Args: { p_care_events: Json; p_visit: Json }
        Returns: string
      }
      save_case: {
        Args: {
          p_care_events: Json
          p_case_id: string
          p_changes: Json
          p_expected_updated_at: string
        }
        Returns: undefined
      }
      update_patient: {
        Args: {
          p_changes: Json
          p_expected_updated_at: string
          p_patient_id: string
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
  public: {
    Enums: {},
  },
} as const
