import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SUPPORTED_TABLES = ['jobs', 'parts', 'labor', 'sublets', 'sublet_items']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    const { shopId, table, format = 'csv', limit = 1000, offset = 0 } = await req.json().catch(() => ({}))

    if (!shopId) {
      return new Response(
        JSON.stringify({ error: 'shopId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!table) {
      return new Response(
        JSON.stringify({ 
          supportedTables: SUPPORTED_TABLES,
          message: 'Specify a table to export'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!SUPPORTED_TABLES.includes(table)) {
      return new Response(
        JSON.stringify({ error: 'Invalid table name', supportedTables: SUPPORTED_TABLES }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    let data: any[] = []
    let error: any = null
    let tableName = ''

    // Query with joins to filter by shop_id
    switch (table) {
      case 'jobs':
        tableName = 'tekmetric_jobs'
        const jobsResult = await supabase
          .from('tekmetric_jobs')
          .select(`
            *,
            tekmetric_repair_orders!inner(shop_id)
          `)
          .eq('tekmetric_repair_orders.shop_id', shopId)
          .range(offset, offset + limit - 1)
        data = jobsResult.data || []
        error = jobsResult.error
        // Remove the nested repair order data from results
        data = data.map(({ tekmetric_repair_orders, ...rest }) => rest)
        break
      case 'parts':
        tableName = 'tekmetric_parts'
        const partsResult = await supabase
          .from('tekmetric_parts')
          .select(`
            *,
            tekmetric_jobs!inner(
              tekmetric_repair_orders!inner(shop_id)
            )
          `)
          .eq('tekmetric_jobs.tekmetric_repair_orders.shop_id', shopId)
          .range(offset, offset + limit - 1)
        data = partsResult.data || []
        error = partsResult.error
        data = data.map(({ tekmetric_jobs, ...rest }) => rest)
        break
      case 'labor':
        tableName = 'tekmetric_labor'
        const laborResult = await supabase
          .from('tekmetric_labor')
          .select(`
            *,
            tekmetric_jobs!inner(
              tekmetric_repair_orders!inner(shop_id)
            )
          `)
          .eq('tekmetric_jobs.tekmetric_repair_orders.shop_id', shopId)
          .range(offset, offset + limit - 1)
        data = laborResult.data || []
        error = laborResult.error
        data = data.map(({ tekmetric_jobs, ...rest }) => rest)
        break
      case 'sublets':
        tableName = 'tekmetric_sublets'
        const subletsResult = await supabase
          .from('tekmetric_sublets')
          .select(`
            *,
            tekmetric_repair_orders!inner(shop_id)
          `)
          .eq('tekmetric_repair_orders.shop_id', shopId)
          .range(offset, offset + limit - 1)
        data = subletsResult.data || []
        error = subletsResult.error
        data = data.map(({ tekmetric_repair_orders, ...rest }) => rest)
        break
      case 'sublet_items':
        tableName = 'tekmetric_sublet_items'
        const subletItemsResult = await supabase
          .from('tekmetric_sublet_items')
          .select(`
            *,
            tekmetric_sublets!inner(
              tekmetric_repair_orders!inner(shop_id)
            )
          `)
          .eq('tekmetric_sublets.tekmetric_repair_orders.shop_id', shopId)
          .range(offset, offset + limit - 1)
        data = subletItemsResult.data || []
        error = subletItemsResult.error
        data = data.map(({ tekmetric_sublets, ...rest }) => rest)
        break
    }

    if (error) {
      console.error('Query error:', error)
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!data || data.length === 0) {
      return new Response(
        format === 'csv' ? '' : JSON.stringify({ data: [], total: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': format === 'csv' ? 'text/csv' : 'application/json' } }
      )
    }

    if (format === 'csv') {
      const headers = Object.keys(data[0])
      const escapeCSV = (val: any) => {
        if (val === null || val === undefined) return ''
        const str = typeof val === 'object' ? JSON.stringify(val) : String(val)
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`
        }
        return str
      }

      const csvHeader = headers.map(h => escapeCSV(h)).join(',')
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
            'Content-Disposition': `attachment; filename="${tableName}_shop_${shopId}_${offset}-${offset + limit}.csv"`
          } 
        }
      )
    }

    return new Response(
      JSON.stringify({ 
        table: tableName,
        shopId,
        data,
        pagination: {
          offset,
          limit,
          count: data.length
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
