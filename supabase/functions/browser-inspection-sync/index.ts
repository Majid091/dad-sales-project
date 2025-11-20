import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.80.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const body = await req.json();
    console.log('Received inspection data:', body);

    // Validate required fields
    if (!body.roNumber || !body.scrapedAt || !body.shopId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: roNumber, shopId, and scrapedAt are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Note: completedDate is optional and can be null

    console.log('Processing inspection for shop:', body.shopId);

    // Extract numeric ID from roNumber (remove # if present)
    const numericId = parseInt(body.roNumber.replace('#', ''));

    // Insert inspection data (completed_date can be null)
    const { data, error } = await supabase
      .from('browser_inspections')
      .insert({
        id: numericId,
        ro_number: body.roNumber,
        shop_id: body.shopId,
        ro_href: body.roHref,
        customer_name: body.customerName,
        vehicle_info: body.vehicleInfo,
        inspection_type: body.inspectionType,
        inspection_href: body.inspectionHref,
        completed_date: body.completedDate || null,
        posted_date: body.postedDate,
        service_writer: body.serviceWriter,
        technician: body.technician,
        ratings_approved: body.ratings?.approved || 0,
        ratings_warning: body.ratings?.warning || 0,
        ratings_rejected: body.ratings?.rejected || 0,
        ratings_removed: body.ratings?.removed || 0,
        attachments_video: body.attachments?.video || 0,
        attachments_photo: body.attachments?.photo || 0,
        attachments_document: body.attachments?.document || 0,
        sent_to_customer: body.sentToCustomer,
        scraped_at: body.scrapedAt,
      })
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Successfully inserted inspection:', data.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        id: data.id,
        message: 'Inspection data saved successfully' 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (err) {
    console.error('Error in browser-inspection-sync:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
