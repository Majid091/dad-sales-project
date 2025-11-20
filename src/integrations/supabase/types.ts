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
      browser_inspections: {
        Row: {
          attachments_document: number | null
          attachments_photo: number | null
          attachments_video: number | null
          completed_date: string | null
          created_at: string
          customer_name: string | null
          id: number
          inspection_href: string | null
          inspection_type: string | null
          posted_date: string | null
          ratings_approved: number | null
          ratings_rejected: number | null
          ratings_removed: number | null
          ratings_warning: number | null
          ro_href: string | null
          ro_number: string
          scraped_at: string
          sent_to_customer: string | null
          service_writer: string | null
          shop_id: number | null
          technician: string | null
          vehicle_info: string | null
        }
        Insert: {
          attachments_document?: number | null
          attachments_photo?: number | null
          attachments_video?: number | null
          completed_date?: string | null
          created_at?: string
          customer_name?: string | null
          id: number
          inspection_href?: string | null
          inspection_type?: string | null
          posted_date?: string | null
          ratings_approved?: number | null
          ratings_rejected?: number | null
          ratings_removed?: number | null
          ratings_warning?: number | null
          ro_href?: string | null
          ro_number: string
          scraped_at: string
          sent_to_customer?: string | null
          service_writer?: string | null
          shop_id?: number | null
          technician?: string | null
          vehicle_info?: string | null
        }
        Update: {
          attachments_document?: number | null
          attachments_photo?: number | null
          attachments_video?: number | null
          completed_date?: string | null
          created_at?: string
          customer_name?: string | null
          id?: number
          inspection_href?: string | null
          inspection_type?: string | null
          posted_date?: string | null
          ratings_approved?: number | null
          ratings_rejected?: number | null
          ratings_removed?: number | null
          ratings_warning?: number | null
          ro_href?: string | null
          ro_number?: string
          scraped_at?: string
          sent_to_customer?: string | null
          service_writer?: string | null
          shop_id?: number | null
          technician?: string | null
          vehicle_info?: string | null
        }
        Relationships: []
      }
      hp_timezone_new: {
        Row: {
          avg_ro: number | null
          created_at: string | null
          discount_total: number | null
          fee_total: number | null
          gross: number | null
          id: string
          labor_profit: number | null
          labor_profit_percent: number | null
          labor_sales: number | null
          month: string
          parts_profit: number | null
          parts_profit_percent: number | null
          parts_sales: number | null
          profit: number | null
          profit_percent: number | null
          ro_count: number | null
          shop_id: number | null
          sublet_profit: number | null
          sublet_profit_percent: number | null
          sublet_sales: number | null
          tm_avg_ro: number | null
          tm_ro_sales: number | null
          total_sales: number | null
          updated_at: string | null
        }
        Insert: {
          avg_ro?: number | null
          created_at?: string | null
          discount_total?: number | null
          fee_total?: number | null
          gross?: number | null
          id?: string
          labor_profit?: number | null
          labor_profit_percent?: number | null
          labor_sales?: number | null
          month: string
          parts_profit?: number | null
          parts_profit_percent?: number | null
          parts_sales?: number | null
          profit?: number | null
          profit_percent?: number | null
          ro_count?: number | null
          shop_id?: number | null
          sublet_profit?: number | null
          sublet_profit_percent?: number | null
          sublet_sales?: number | null
          tm_avg_ro?: number | null
          tm_ro_sales?: number | null
          total_sales?: number | null
          updated_at?: string | null
        }
        Update: {
          avg_ro?: number | null
          created_at?: string | null
          discount_total?: number | null
          fee_total?: number | null
          gross?: number | null
          id?: string
          labor_profit?: number | null
          labor_profit_percent?: number | null
          labor_sales?: number | null
          month?: string
          parts_profit?: number | null
          parts_profit_percent?: number | null
          parts_sales?: number | null
          profit?: number | null
          profit_percent?: number | null
          ro_count?: number | null
          shop_id?: number | null
          sublet_profit?: number | null
          sublet_profit_percent?: number | null
          sublet_sales?: number | null
          tm_avg_ro?: number | null
          tm_ro_sales?: number | null
          total_sales?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hp_timezone_new_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_items: {
        Row: {
          id: string
          inspection_completed_date: string | null
          inspection_id: number
          last_sync_at: string | null
          media_count: number | null
          name: string | null
          notes: string | null
          posted_date: string | null
          severity: string | null
          status: string | null
          updated_at_tm: string | null
        }
        Insert: {
          id: string
          inspection_completed_date?: string | null
          inspection_id: number
          last_sync_at?: string | null
          media_count?: number | null
          name?: string | null
          notes?: string | null
          posted_date?: string | null
          severity?: string | null
          status?: string | null
          updated_at_tm?: string | null
        }
        Update: {
          id?: string
          inspection_completed_date?: string | null
          inspection_id?: number
          last_sync_at?: string | null
          media_count?: number | null
          name?: string | null
          notes?: string | null
          posted_date?: string | null
          severity?: string | null
          status?: string | null
          updated_at_tm?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inspection_items_inspection_fkey"
            columns: ["inspection_id", "inspection_completed_date"]
            isOneToOne: false
            referencedRelation: "browser_inspections"
            referencedColumns: ["id", "completed_date"]
          },
        ]
      }
      inspection_shares: {
        Row: {
          channel: string | null
          id: string
          inspection_id: number
          last_sync_at: string | null
          sent_at: string | null
          viewed: boolean | null
          viewed_at: string | null
        }
        Insert: {
          channel?: string | null
          id: string
          inspection_id: number
          last_sync_at?: string | null
          sent_at?: string | null
          viewed?: boolean | null
          viewed_at?: string | null
        }
        Update: {
          channel?: string | null
          id?: string
          inspection_id?: number
          last_sync_at?: string | null
          sent_at?: string | null
          viewed?: boolean | null
          viewed_at?: string | null
        }
        Relationships: []
      }
      quick_actions: {
        Row: {
          completed: boolean
          created_at: string
          icon: string
          id: string
          text: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          created_at?: string
          icon?: string
          id?: string
          text: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          icon?: string
          id?: string
          text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tekmetric_appointments: {
        Row: {
          created_at: string
          created_at_tm: string | null
          customer_id: number | null
          deleted_at_tm: string | null
          end_time: string
          id: number
          last_sync_at: string | null
          notes: string | null
          service_writer_id: number | null
          shop_id: number
          start_time: string
          status: string | null
          technician_id: number | null
          updated_at: string
          updated_at_tm: string | null
          vehicle_id: number | null
        }
        Insert: {
          created_at?: string
          created_at_tm?: string | null
          customer_id?: number | null
          deleted_at_tm?: string | null
          end_time: string
          id: number
          last_sync_at?: string | null
          notes?: string | null
          service_writer_id?: number | null
          shop_id: number
          start_time: string
          status?: string | null
          technician_id?: number | null
          updated_at?: string
          updated_at_tm?: string | null
          vehicle_id?: number | null
        }
        Update: {
          created_at?: string
          created_at_tm?: string | null
          customer_id?: number | null
          deleted_at_tm?: string | null
          end_time?: string
          id?: number
          last_sync_at?: string | null
          notes?: string | null
          service_writer_id?: number | null
          shop_id?: number
          start_time?: string
          status?: string | null
          technician_id?: number | null
          updated_at?: string
          updated_at_tm?: string | null
          vehicle_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_appointments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_appointments_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_appointments_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_canned_job_labor: {
        Row: {
          canned_job_id: number
          complete: boolean | null
          created_at: string
          hours: number
          id: number
          last_sync_at: string | null
          name: string
          rate: number
        }
        Insert: {
          canned_job_id: number
          complete?: boolean | null
          created_at?: string
          hours: number
          id: number
          last_sync_at?: string | null
          name: string
          rate: number
        }
        Update: {
          canned_job_id?: number
          complete?: boolean | null
          created_at?: string
          hours?: number
          id?: number
          last_sync_at?: string | null
          name?: string
          rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_canned_job_labor_canned_job_id_fkey"
            columns: ["canned_job_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_canned_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_canned_job_parts: {
        Row: {
          brand: string | null
          canned_job_id: number
          cost: number | null
          created_at: string
          description: string | null
          id: number
          last_sync_at: string | null
          name: string | null
          part_number: string | null
          part_type_code: string | null
          part_type_id: number | null
          part_type_name: string | null
          quantity: number
          retail: number | null
        }
        Insert: {
          brand?: string | null
          canned_job_id: number
          cost?: number | null
          created_at?: string
          description?: string | null
          id: number
          last_sync_at?: string | null
          name?: string | null
          part_number?: string | null
          part_type_code?: string | null
          part_type_id?: number | null
          part_type_name?: string | null
          quantity?: number
          retail?: number | null
        }
        Update: {
          brand?: string | null
          canned_job_id?: number
          cost?: number | null
          created_at?: string
          description?: string | null
          id?: number
          last_sync_at?: string | null
          name?: string | null
          part_number?: string | null
          part_type_code?: string | null
          part_type_id?: number | null
          part_type_name?: string | null
          quantity?: number
          retail?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_canned_job_parts_canned_job_id_fkey"
            columns: ["canned_job_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_canned_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_canned_jobs: {
        Row: {
          created_at: string
          id: number
          job_category_code: string | null
          job_template_type: string | null
          last_sync_at: string | null
          name: string
          note: string | null
          package_price: boolean | null
          shop_id: number
          total_cost: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id: number
          job_category_code?: string | null
          job_template_type?: string | null
          last_sync_at?: string | null
          name: string
          note?: string | null
          package_price?: boolean | null
          shop_id: number
          total_cost?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: number
          job_category_code?: string | null
          job_template_type?: string | null
          last_sync_at?: string | null
          name?: string
          note?: string | null
          package_price?: boolean | null
          shop_id?: number
          total_cost?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_canned_jobs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_customer_concerns: {
        Row: {
          concern: string
          created_at: string
          id: number
          last_sync_at: string | null
          repair_order_id: number
          tech_comment: string | null
        }
        Insert: {
          concern: string
          created_at?: string
          id: number
          last_sync_at?: string | null
          repair_order_id: number
          tech_comment?: string | null
        }
        Update: {
          concern?: string
          created_at?: string
          id?: number
          last_sync_at?: string | null
          repair_order_id?: number
          tech_comment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_customer_concerns_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_customer_concerns_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics_view"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_customer_concerns_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_repair_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_customer_phones: {
        Row: {
          created_at: string
          customer_id: number
          id: number
          is_primary: boolean | null
          last_sync_at: string | null
          phone_number: string
          phone_type: string | null
        }
        Insert: {
          created_at?: string
          customer_id: number
          id?: number
          is_primary?: boolean | null
          last_sync_at?: string | null
          phone_number: string
          phone_type?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: number
          id?: number
          is_primary?: boolean | null
          last_sync_at?: string | null
          phone_number?: string
          phone_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_customer_phones_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_customers: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          birthday: string | null
          city: string | null
          contact_first_name: string | null
          contact_last_name: string | null
          created_at: string
          created_at_tm: string | null
          credit_limit: number | null
          customer_type_code: string | null
          customer_type_id: number
          customer_type_name: string | null
          deleted_at_tm: string | null
          eligible_for_accounts_receivable: boolean | null
          email: string | null
          first_name: string
          full_address: string | null
          id: number
          last_name: string | null
          last_sync_at: string | null
          notes: string | null
          ok_for_marketing: boolean | null
          shop_id: number
          state: string | null
          updated_at: string
          updated_at_tm: string | null
          zip: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          birthday?: string | null
          city?: string | null
          contact_first_name?: string | null
          contact_last_name?: string | null
          created_at?: string
          created_at_tm?: string | null
          credit_limit?: number | null
          customer_type_code?: string | null
          customer_type_id?: number
          customer_type_name?: string | null
          deleted_at_tm?: string | null
          eligible_for_accounts_receivable?: boolean | null
          email?: string | null
          first_name: string
          full_address?: string | null
          id: number
          last_name?: string | null
          last_sync_at?: string | null
          notes?: string | null
          ok_for_marketing?: boolean | null
          shop_id: number
          state?: string | null
          updated_at?: string
          updated_at_tm?: string | null
          zip?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          birthday?: string | null
          city?: string | null
          contact_first_name?: string | null
          contact_last_name?: string | null
          created_at?: string
          created_at_tm?: string | null
          credit_limit?: number | null
          customer_type_code?: string | null
          customer_type_id?: number
          customer_type_name?: string | null
          deleted_at_tm?: string | null
          eligible_for_accounts_receivable?: boolean | null
          email?: string | null
          first_name?: string
          full_address?: string | null
          id?: number
          last_name?: string | null
          last_sync_at?: string | null
          notes?: string | null
          ok_for_marketing?: boolean | null
          shop_id?: number
          state?: string | null
          updated_at?: string
          updated_at_tm?: string | null
          zip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_customers_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_discounts: {
        Row: {
          created_at: string
          id: number
          job_id: number | null
          last_sync_at: string | null
          name: string
          repair_order_id: number | null
          total: number
        }
        Insert: {
          created_at?: string
          id: number
          job_id?: number | null
          last_sync_at?: string | null
          name: string
          repair_order_id?: number | null
          total: number
        }
        Update: {
          created_at?: string
          id?: number
          job_id?: number | null
          last_sync_at?: string | null
          name?: string
          repair_order_id?: number | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_discounts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_discounts_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_discounts_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics_view"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_discounts_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_repair_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_employees: {
        Row: {
          created_at: string
          created_at_tm: string | null
          email: string | null
          employee_type_code: string | null
          employee_type_id: number | null
          employee_type_name: string | null
          first_name: string | null
          id: number
          is_active: boolean | null
          last_name: string | null
          last_sync_at: string | null
          phone: string | null
          shop_id: number
          updated_at: string
          updated_at_tm: string | null
        }
        Insert: {
          created_at?: string
          created_at_tm?: string | null
          email?: string | null
          employee_type_code?: string | null
          employee_type_id?: number | null
          employee_type_name?: string | null
          first_name?: string | null
          id: number
          is_active?: boolean | null
          last_name?: string | null
          last_sync_at?: string | null
          phone?: string | null
          shop_id: number
          updated_at?: string
          updated_at_tm?: string | null
        }
        Update: {
          created_at?: string
          created_at_tm?: string | null
          email?: string | null
          employee_type_code?: string | null
          employee_type_id?: number | null
          employee_type_name?: string | null
          first_name?: string | null
          id?: number
          is_active?: boolean | null
          last_name?: string | null
          last_sync_at?: string | null
          phone?: string | null
          shop_id?: number
          updated_at?: string
          updated_at_tm?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_employees_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_fees: {
        Row: {
          created_at: string
          id: number
          job_id: number | null
          last_sync_at: string | null
          name: string
          repair_order_id: number | null
          total: number
        }
        Insert: {
          created_at?: string
          id: number
          job_id?: number | null
          last_sync_at?: string | null
          name: string
          repair_order_id?: number | null
          total: number
        }
        Update: {
          created_at?: string
          id?: number
          job_id?: number | null
          last_sync_at?: string | null
          name?: string
          repair_order_id?: number | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_fees_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_fees_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_fees_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics_view"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_fees_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_repair_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_historical_performance: {
        Row: {
          avg_ro: number
          created_at: string
          discount_total: number
          fee_total: number
          gross: number
          id: string
          labor_profit: number
          labor_profit_percent: number
          labor_sales: number
          month: string
          parts_profit: number
          parts_profit_percent: number
          parts_sales: number
          profit: number
          profit_percent: number
          ro_count: number
          shop_id: number | null
          sublet_profit: number
          sublet_profit_percent: number
          sublet_sales: number
          tm_avg_ro: number | null
          tm_ro_sales: number | null
          total_sales: number | null
          updated_at: string
        }
        Insert: {
          avg_ro?: number
          created_at?: string
          discount_total?: number
          fee_total?: number
          gross?: number
          id?: string
          labor_profit?: number
          labor_profit_percent?: number
          labor_sales?: number
          month: string
          parts_profit?: number
          parts_profit_percent?: number
          parts_sales?: number
          profit?: number
          profit_percent?: number
          ro_count?: number
          shop_id?: number | null
          sublet_profit?: number
          sublet_profit_percent?: number
          sublet_sales?: number
          tm_avg_ro?: number | null
          tm_ro_sales?: number | null
          total_sales?: number | null
          updated_at?: string
        }
        Update: {
          avg_ro?: number
          created_at?: string
          discount_total?: number
          fee_total?: number
          gross?: number
          id?: string
          labor_profit?: number
          labor_profit_percent?: number
          labor_sales?: number
          month?: string
          parts_profit?: number
          parts_profit_percent?: number
          parts_sales?: number
          profit?: number
          profit_percent?: number
          ro_count?: number
          shop_id?: number | null
          sublet_profit?: number
          sublet_profit_percent?: number
          sublet_sales?: number
          tm_avg_ro?: number | null
          tm_ro_sales?: number | null
          total_sales?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_historical_performance_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_jobs: {
        Row: {
          authorized: boolean | null
          authorized_date: string | null
          created_at: string
          created_at_tm: string | null
          customer_id: number | null
          discount_total: number | null
          fee_total: number | null
          id: number
          labor_hours: number | null
          labor_total: number | null
          last_sync_at: string | null
          logged_hours: number | null
          name: string
          note: string | null
          parts_total: number | null
          repair_order_id: number
          selected: boolean | null
          sort_order: number | null
          subtotal: number | null
          technician_id: number | null
          updated_at: string
          updated_at_tm: string | null
          vehicle_id: number | null
        }
        Insert: {
          authorized?: boolean | null
          authorized_date?: string | null
          created_at?: string
          created_at_tm?: string | null
          customer_id?: number | null
          discount_total?: number | null
          fee_total?: number | null
          id: number
          labor_hours?: number | null
          labor_total?: number | null
          last_sync_at?: string | null
          logged_hours?: number | null
          name: string
          note?: string | null
          parts_total?: number | null
          repair_order_id: number
          selected?: boolean | null
          sort_order?: number | null
          subtotal?: number | null
          technician_id?: number | null
          updated_at?: string
          updated_at_tm?: string | null
          vehicle_id?: number | null
        }
        Update: {
          authorized?: boolean | null
          authorized_date?: string | null
          created_at?: string
          created_at_tm?: string | null
          customer_id?: number | null
          discount_total?: number | null
          fee_total?: number | null
          id?: number
          labor_hours?: number | null
          labor_total?: number | null
          last_sync_at?: string | null
          logged_hours?: number | null
          name?: string
          note?: string | null
          parts_total?: number | null
          repair_order_id?: number
          selected?: boolean | null
          sort_order?: number | null
          subtotal?: number | null
          technician_id?: number | null
          updated_at?: string
          updated_at_tm?: string | null
          vehicle_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_jobs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_jobs_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_jobs_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics_view"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_jobs_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_repair_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_jobs_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_labor: {
        Row: {
          complete: boolean | null
          created_at: string
          hours: number
          id: number
          job_id: number
          last_sync_at: string | null
          name: string
          rate: number
          technician_id: number | null
          updated_at: string
        }
        Insert: {
          complete?: boolean | null
          created_at?: string
          hours: number
          id: number
          job_id: number
          last_sync_at?: string | null
          name: string
          rate: number
          technician_id?: number | null
          updated_at?: string
        }
        Update: {
          complete?: boolean | null
          created_at?: string
          hours?: number
          id?: number
          job_id?: number
          last_sync_at?: string | null
          name?: string
          rate?: number
          technician_id?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_labor_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_parts: {
        Row: {
          brand: string | null
          construction_type: string | null
          cost: number | null
          created_at: string
          description: string | null
          diameter: number | null
          dot_numbers: string[] | null
          id: number
          job_id: number
          last_sync_at: string | null
          load_index: string | null
          model: string | null
          name: string | null
          part_number: string | null
          part_status: string | null
          part_type_code: string | null
          part_type_id: number | null
          part_type_name: string | null
          quantity: number
          ratio: number | null
          retail: number | null
          speed_rating: string | null
          updated_at: string
          width: string | null
        }
        Insert: {
          brand?: string | null
          construction_type?: string | null
          cost?: number | null
          created_at?: string
          description?: string | null
          diameter?: number | null
          dot_numbers?: string[] | null
          id: number
          job_id: number
          last_sync_at?: string | null
          load_index?: string | null
          model?: string | null
          name?: string | null
          part_number?: string | null
          part_status?: string | null
          part_type_code?: string | null
          part_type_id?: number | null
          part_type_name?: string | null
          quantity?: number
          ratio?: number | null
          retail?: number | null
          speed_rating?: string | null
          updated_at?: string
          width?: string | null
        }
        Update: {
          brand?: string | null
          construction_type?: string | null
          cost?: number | null
          created_at?: string
          description?: string | null
          diameter?: number | null
          dot_numbers?: string[] | null
          id?: number
          job_id?: number
          last_sync_at?: string | null
          load_index?: string | null
          model?: string | null
          name?: string | null
          part_number?: string | null
          part_status?: string | null
          part_type_code?: string | null
          part_type_id?: number | null
          part_type_name?: string | null
          quantity?: number
          ratio?: number | null
          retail?: number | null
          speed_rating?: string | null
          updated_at?: string
          width?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_parts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_repair_orders: {
        Row: {
          amount_paid: number | null
          appointment_start_time: string | null
          color: string | null
          completed_date: string | null
          created_at: string
          created_at_tm: string | null
          custom_label_name: string | null
          customer_id: number | null
          deleted_at_tm: string | null
          discount_total: number | null
          fee_total: number | null
          id: number
          keytag: string | null
          label_code: string | null
          label_id: number | null
          label_name: string | null
          labor_sales: number | null
          last_sync_at: string | null
          miles_in: number | null
          miles_out: number | null
          parts_sales: number | null
          posted_date: string | null
          repair_order_number: number
          service_writer_id: number | null
          shop_id: number
          status_code: string | null
          status_id: number | null
          status_name: string | null
          sublet_sales: number | null
          taxes: number | null
          technician_id: number | null
          total_sales: number | null
          updated_at: string
          updated_at_tm: string | null
          vehicle_id: number | null
        }
        Insert: {
          amount_paid?: number | null
          appointment_start_time?: string | null
          color?: string | null
          completed_date?: string | null
          created_at?: string
          created_at_tm?: string | null
          custom_label_name?: string | null
          customer_id?: number | null
          deleted_at_tm?: string | null
          discount_total?: number | null
          fee_total?: number | null
          id: number
          keytag?: string | null
          label_code?: string | null
          label_id?: number | null
          label_name?: string | null
          labor_sales?: number | null
          last_sync_at?: string | null
          miles_in?: number | null
          miles_out?: number | null
          parts_sales?: number | null
          posted_date?: string | null
          repair_order_number: number
          service_writer_id?: number | null
          shop_id: number
          status_code?: string | null
          status_id?: number | null
          status_name?: string | null
          sublet_sales?: number | null
          taxes?: number | null
          technician_id?: number | null
          total_sales?: number | null
          updated_at?: string
          updated_at_tm?: string | null
          vehicle_id?: number | null
        }
        Update: {
          amount_paid?: number | null
          appointment_start_time?: string | null
          color?: string | null
          completed_date?: string | null
          created_at?: string
          created_at_tm?: string | null
          custom_label_name?: string | null
          customer_id?: number | null
          deleted_at_tm?: string | null
          discount_total?: number | null
          fee_total?: number | null
          id?: number
          keytag?: string | null
          label_code?: string | null
          label_id?: number | null
          label_name?: string | null
          labor_sales?: number | null
          last_sync_at?: string | null
          miles_in?: number | null
          miles_out?: number | null
          parts_sales?: number | null
          posted_date?: string | null
          repair_order_number?: number
          service_writer_id?: number | null
          shop_id?: number
          status_code?: string | null
          status_id?: number | null
          status_name?: string | null
          sublet_sales?: number | null
          taxes?: number | null
          technician_id?: number | null
          total_sales?: number | null
          updated_at?: string
          updated_at_tm?: string | null
          vehicle_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_repair_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_repair_orders_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_repair_orders_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_shops: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          city: string | null
          created_at: string
          full_address: string | null
          id: number
          name: string
          phone: string | null
          state: string | null
          timezone: string | null
          updated_at: string
          zip: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          created_at?: string
          full_address?: string | null
          id: number
          name: string
          phone?: string | null
          state?: string | null
          timezone?: string | null
          updated_at?: string
          zip?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          created_at?: string
          full_address?: string | null
          id?: number
          name?: string
          phone?: string | null
          state?: string | null
          timezone?: string | null
          updated_at?: string
          zip?: string | null
        }
        Relationships: []
      }
      tekmetric_sublet_items: {
        Row: {
          complete: boolean | null
          cost: number | null
          created_at: string
          id: number
          last_sync_at: string | null
          name: string
          price: number | null
          sublet_id: number
        }
        Insert: {
          complete?: boolean | null
          cost?: number | null
          created_at?: string
          id: number
          last_sync_at?: string | null
          name: string
          price?: number | null
          sublet_id: number
        }
        Update: {
          complete?: boolean | null
          cost?: number | null
          created_at?: string
          id?: number
          last_sync_at?: string | null
          name?: string
          price?: number | null
          sublet_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_sublet_items_sublet_id_fkey"
            columns: ["sublet_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_sublets"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_sublets: {
        Row: {
          authorized: boolean | null
          authorized_date: string | null
          cost: number | null
          created_at: string
          id: number
          last_sync_at: string | null
          name: string
          note: string | null
          price: number | null
          repair_order_id: number
          selected: boolean | null
          updated_at: string
          vendor_id: number | null
          vendor_name: string | null
          vendor_nickname: string | null
          vendor_phone: string | null
          vendor_website: string | null
        }
        Insert: {
          authorized?: boolean | null
          authorized_date?: string | null
          cost?: number | null
          created_at?: string
          id: number
          last_sync_at?: string | null
          name: string
          note?: string | null
          price?: number | null
          repair_order_id: number
          selected?: boolean | null
          updated_at?: string
          vendor_id?: number | null
          vendor_name?: string | null
          vendor_nickname?: string | null
          vendor_phone?: string | null
          vendor_website?: string | null
        }
        Update: {
          authorized?: boolean | null
          authorized_date?: string | null
          cost?: number | null
          created_at?: string
          id?: number
          last_sync_at?: string | null
          name?: string
          note?: string | null
          price?: number | null
          repair_order_id?: number
          selected?: boolean | null
          updated_at?: string
          vendor_id?: number | null
          vendor_name?: string | null
          vendor_nickname?: string | null
          vendor_phone?: string | null
          vendor_website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_sublets_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_sublets_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_metrics_view"
            referencedColumns: ["repair_order_id"]
          },
          {
            foreignKeyName: "tekmetric_sublets_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_repair_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_sync_log: {
        Row: {
          end_date: string | null
          error_message: string | null
          id: string
          records_synced: number
          shop_id: number | null
          start_date: string | null
          success: boolean
          sync_type: string
          synced_at: string
        }
        Insert: {
          end_date?: string | null
          error_message?: string | null
          id?: string
          records_synced?: number
          shop_id?: number | null
          start_date?: string | null
          success?: boolean
          sync_type: string
          synced_at?: string
        }
        Update: {
          end_date?: string | null
          error_message?: string | null
          id?: string
          records_synced?: number
          shop_id?: number | null
          start_date?: string | null
          success?: boolean
          sync_type?: string
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_sync_log_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_sync_progress: {
        Row: {
          created_at: string | null
          id: string
          last_processed_id: number | null
          last_updated: string | null
          page_number: number | null
          phase: string
          records_synced: number | null
          shop_id: number
          status: string | null
          total_pages: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          last_processed_id?: number | null
          last_updated?: string | null
          page_number?: number | null
          phase: string
          records_synced?: number | null
          shop_id: number
          status?: string | null
          total_pages?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          last_processed_id?: number | null
          last_updated?: string | null
          page_number?: number | null
          phase?: string
          records_synced?: number | null
          shop_id?: number
          status?: string | null
          total_pages?: number | null
        }
        Relationships: []
      }
      tekmetric_vehicles: {
        Row: {
          body_type: string | null
          color: string | null
          created_at: string
          created_at_tm: string | null
          customer_id: number
          deleted_at_tm: string | null
          drive_type: string | null
          engine: string | null
          id: number
          last_sync_at: string | null
          license_plate: string | null
          make: string | null
          model: string | null
          notes: string | null
          production_date: string | null
          shop_id: number
          state: string | null
          sub_model: string | null
          transmission: string | null
          unit_number: string | null
          updated_at: string
          updated_at_tm: string | null
          vin: string | null
          year: number | null
        }
        Insert: {
          body_type?: string | null
          color?: string | null
          created_at?: string
          created_at_tm?: string | null
          customer_id: number
          deleted_at_tm?: string | null
          drive_type?: string | null
          engine?: string | null
          id: number
          last_sync_at?: string | null
          license_plate?: string | null
          make?: string | null
          model?: string | null
          notes?: string | null
          production_date?: string | null
          shop_id: number
          state?: string | null
          sub_model?: string | null
          transmission?: string | null
          unit_number?: string | null
          updated_at?: string
          updated_at_tm?: string | null
          vin?: string | null
          year?: number | null
        }
        Update: {
          body_type?: string | null
          color?: string | null
          created_at?: string
          created_at_tm?: string | null
          customer_id?: number
          deleted_at_tm?: string | null
          drive_type?: string | null
          engine?: string | null
          id?: number
          last_sync_at?: string | null
          license_plate?: string | null
          make?: string | null
          model?: string | null
          notes?: string | null
          production_date?: string | null
          shop_id?: number
          state?: string | null
          sub_model?: string | null
          transmission?: string | null
          unit_number?: string | null
          updated_at?: string
          updated_at_tm?: string | null
          vin?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_vehicles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tekmetric_vehicles_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      tekmetric_wip_jobs: {
        Row: {
          balance_due: number | null
          created_at: string
          customer_first_name: string | null
          customer_last_name: string | null
          days_in_shop: number
          deposits_total: number
          id: string
          is_completed: boolean
          raw_data: Json | null
          ro_date: string | null
          ro_number: string
          shop_id: number | null
          status: Database["public"]["Enums"]["job_status"]
          total: number
          updated_at: string
          vehicle_make: string | null
          vehicle_model: string | null
          vehicle_year: number | null
        }
        Insert: {
          balance_due?: number | null
          created_at?: string
          customer_first_name?: string | null
          customer_last_name?: string | null
          days_in_shop?: number
          deposits_total?: number
          id: string
          is_completed?: boolean
          raw_data?: Json | null
          ro_date?: string | null
          ro_number: string
          shop_id?: number | null
          status?: Database["public"]["Enums"]["job_status"]
          total?: number
          updated_at?: string
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_year?: number | null
        }
        Update: {
          balance_due?: number | null
          created_at?: string
          customer_first_name?: string | null
          customer_last_name?: string | null
          days_in_shop?: number
          deposits_total?: number
          id?: string
          is_completed?: boolean
          raw_data?: Json | null
          ro_date?: string | null
          ro_number?: string
          shop_id?: number | null
          status?: Database["public"]["Enums"]["job_status"]
          total?: number
          updated_at?: string
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_wip_jobs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      repair_order_metrics: {
        Row: {
          amount_paid_cents: number | null
          amount_paid_dollars: number | null
          anchor_month: string | null
          discount_total_cents: number | null
          discount_total_dollars: number | null
          fee_total_cents: number | null
          fee_total_dollars: number | null
          gross_dollars: number | null
          labor_cost_dollars: number | null
          labor_sales_cents: number | null
          labor_sales_dollars: number | null
          month_anchor: string | null
          parts_cost_dollars: number | null
          parts_sales_cents: number | null
          parts_sales_dollars: number | null
          profit_dollars: number | null
          repair_order_id: number | null
          repair_order_number: number | null
          shop_id: number | null
          sublet_cost_dollars: number | null
          sublet_sales_cents: number | null
          sublet_sales_dollars: number | null
          taxes_cents: number | null
          taxes_dollars: number | null
          total_sales_cents: number | null
          total_sales_dollars: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_repair_orders_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_order_metrics_view: {
        Row: {
          amount_paid_cents: number | null
          amount_paid_dollars: number | null
          anchor_month: string | null
          discount_total_cents: number | null
          discount_total_dollars: number | null
          fee_total_cents: number | null
          fee_total_dollars: number | null
          gross_dollars: number | null
          labor_cost_dollars: number | null
          labor_sales_cents: number | null
          labor_sales_dollars: number | null
          month_anchor: string | null
          parts_cost_dollars: number | null
          parts_sales_cents: number | null
          parts_sales_dollars: number | null
          profit_dollars: number | null
          repair_order_id: number | null
          repair_order_number: number | null
          shop_id: number | null
          sublet_cost_dollars: number | null
          sublet_sales_cents: number | null
          sublet_sales_dollars: number | null
          taxes_cents: number | null
          taxes_dollars: number | null
          total_sales_cents: number | null
          total_sales_dollars: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tekmetric_repair_orders_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "tekmetric_shops"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      get_repair_order_field_stats: {
        Args: { p_shop_id?: number }
        Returns: {
          field_name: string
          null_records: number
          percent_populated: number
          populated_records: number
          total_records: number
        }[]
      }
      refresh_repair_order_metrics: { Args: never; Returns: undefined }
    }
    Enums: {
      job_status: "IN_PROGRESS" | "AGING" | "URGENT" | "COMPLETED"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      job_status: ["IN_PROGRESS", "AGING", "URGENT", "COMPLETED"],
    },
  },
} as const
