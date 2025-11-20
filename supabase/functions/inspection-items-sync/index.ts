import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.80.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

const cleanInspectionId = (inspectionId: string | number): string => {
  if (!inspectionId) return inspectionId as string;
  const idString = String(inspectionId);
  return idString.startsWith("#") ? idString.substring(1) : idString;
};

const toIsoString = (value: any): string | null => {
  if (!value) return null;
  try {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString();
    }
  } catch {
    // ignore parsing errors
  }
  return null;
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed. Use POST." }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

    if (!supabaseUrl || !serviceKey) {
      console.error("Missing Supabase environment variables");
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    let payload;
    try {
      payload = await req.json();
    } catch (error) {
      console.error("Invalid JSON payload", error);
      return new Response(
        JSON.stringify({ error: "Invalid JSON payload" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

    if (!payload?.inspectionId) {
      return new Response(
        JSON.stringify({ error: "Missing required field: inspectionId" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

    const cleanedInspectionId = cleanInspectionId(payload.inspectionId);
    const inspectionIdInt = Number.parseInt(cleanedInspectionId, 10);

    if (Number.isNaN(inspectionIdInt)) {
      return new Response(
        JSON.stringify({ error: "inspectionId must contain numeric characters only" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

    // Get the inspection_completed_date from browser_inspections
    const { data: inspection, error: inspectionError } = await supabase
      .from('browser_inspections')
      .select('completed_date')
      .eq('id', inspectionIdInt)
      .single();

    if (inspectionError || !inspection) {
      console.error("Inspection not found:", inspectionError);
      return new Response(
        JSON.stringify({ error: "Inspection not found. Please sync inspection first." }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

    const recordId = String(payload.id ?? `${cleanedInspectionId}-${Date.now()}`);
    const nowIso = new Date().toISOString();

    const dbData: any = {
      id: recordId,
      inspection_id: inspectionIdInt,
      inspection_completed_date: inspection.completed_date,
      media_count: Number.isFinite(Number(payload.mediaCount)) ? Number(payload.mediaCount) : 0,
      updated_at_tm: toIsoString(payload.updatedAtTm) || nowIso,
      posted_date: toIsoString(payload.postedDate),
      last_sync_at: nowIso
    };

    if (payload.status) dbData.status = payload.status;
    if (payload.name) dbData.name = payload.name;
    if (payload.notes) dbData.notes = payload.notes;
    if (payload.severity) dbData.severity = payload.severity;

    // Check for existing record with same inspection_id, inspection_completed_date, and name
    const { data: existingItem } = await supabase
      .from('inspection_items')
      .select('id')
      .eq('inspection_id', inspectionIdInt)
      .eq('inspection_completed_date', inspection.completed_date)
      .eq('name', payload.name || '')
      .maybeSingle();

    if (existingItem) {
      // Update existing record
      const { data, error } = await supabase
        .from("inspection_items")
        .update(dbData)
        .eq('id', existingItem.id)
        .select()
        .single();

      if (error) {
        console.error("Supabase update error:", error);
        return new Response(
          JSON.stringify({ error: "Database error", details: error.message }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "Inspection item updated successfully",
          data
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

    // Insert new record
    const { data, error } = await supabase
      .from("inspection_items")
      .insert(dbData)
      .select()
      .single();

    if (error) {
      const duplicate = error.code === "23505" || 
                       error.message?.toLowerCase?.().includes("duplicate") || 
                       error.message?.toLowerCase?.().includes("unique");
      
      if (duplicate) {
        return new Response(
          JSON.stringify({
            message: "Item already exists",
            duplicate: true
          }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          }
        );
      }

      console.error("Supabase error:", error);
      return new Response(
        JSON.stringify({ error: "Database error", details: error.message }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Inspection item synced successfully",
        data
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error"
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
});
