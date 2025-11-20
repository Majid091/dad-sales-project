import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// List of all tables to export
const TABLES = [
  'tekmetric_shops',
  'tekmetric_customers',
  'tekmetric_customer_phones',
  'tekmetric_vehicles',
  'tekmetric_employees',
  'tekmetric_repair_orders',
  'tekmetric_jobs',
  'tekmetric_labor',
  'tekmetric_parts',
  'tekmetric_sublets',
  'tekmetric_sublet_items',
  'tekmetric_fees',
  'tekmetric_discounts',
  'tekmetric_customer_concerns',
  'tekmetric_canned_jobs',
  'tekmetric_canned_job_labor',
  'tekmetric_canned_job_parts',
  'tekmetric_appointments',
  'tekmetric_wip_jobs',
  'tekmetric_historical_performance',
  'tekmetric_sync_log',
  'tekmetric_sync_progress',
  'browser_inspections',
  'inspections',
  'inspection_items',
  'inspection_shares',
  'quick_actions'
]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    const { table: tableName, limit = 1000, offset = 0, format = 'json' } = await req.json().catch(() => ({}))

    // If no table specified, return list of tables with counts
    if (!tableName) {
      const tableCounts = await Promise.all(
        TABLES.map(async (table) => {
          const { count, error } = await supabase
            .from(table)
            .select('*', { count: 'exact', head: true })
          
          return {
            table,
            count: error ? 0 : count,
            error: error?.message
          }
        })
      )

      return new Response(
        JSON.stringify({ tables: tableCounts, totalTables: TABLES.length }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate table name
    if (!TABLES.includes(tableName)) {
      return new Response(
        JSON.stringify({ error: 'Invalid table name' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get data with pagination
    const { data, error, count } = await supabase
      .from(tableName)
      .select('*', { count: 'exact' })
      .range(offset, offset + limit - 1)

    if (error) {
      throw error
    }

    if (format === 'sql' && data) {
      // Generate SQL INSERT statements
      const sqlStatements = data.map(row => {
        const columns = Object.keys(row).join(', ')
        const values = Object.values(row).map(val => {
          if (val === null) return 'NULL'
          if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`
          if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'`
          return val
        }).join(', ')
        return `INSERT INTO ${tableName} (${columns}) VALUES (${values});`
      }).join('\n')

      return new Response(
        sqlStatements,
        { 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'text/plain',
            'Content-Disposition': `attachment; filename="${tableName}_${offset}-${offset + limit}.sql"`
          } 
        }
      )
    }

    if (format === 'csv' && data) {
      // Generate CSV format
      if (data.length === 0) {
        return new Response('', {
          headers: { ...corsHeaders, 'Content-Type': 'text/csv' },
        })
      }

      // Get headers from first row
      const headers = Object.keys(data[0])
      
      // Helper function to escape CSV values
      const escapeCSV = (val: any) => {
        if (val === null || val === undefined) return ''
        const str = typeof val === 'object' ? JSON.stringify(val) : String(val)
        // Escape quotes and wrap in quotes if contains comma, quote, or newline
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`
        }
        return str
      }

      // Create CSV header row
      const csvHeader = headers.map(h => escapeCSV(h)).join(',')
      
      // Create CSV data rows
      const csvRows = data.map(row => 
        headers.map(header => escapeCSV(row[header])).join(',')
      ).join('\n')

      const csv = `${csvHeader}\n${csvRows}`

      return new Response(
        csv,
        { 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="${tableName}_${offset}-${offset + limit}.csv"`
          } 
        }
      )
    }

    // Return JSON format
    return new Response(
      JSON.stringify({ 
        table: tableName,
        data,
        pagination: {
          offset,
          limit,
          total: count,
          hasMore: (offset + limit) < (count || 0)
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: any) {
    console.error('Export error:', error)
    return new Response(
      JSON.stringify({ error: error?.message || 'Export failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
