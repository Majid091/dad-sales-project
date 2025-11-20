import Papa from 'papaparse';
import { supabase } from '@/integrations/supabase/client';

// Helper to parse JSON fields safely
const parseJsonField = (field: any): any[] => {
  if (!field || field === 'null' || field === '') return [];
  
  try {
    // Replace single quotes with double quotes for valid JSON
    const jsonStr = field.replace(/'/g, '"')
      .replace(/False/g, 'false')
      .replace(/True/g, 'true')
      .replace(/None/g, 'null');
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error('Failed to parse JSON field:', field, e);
    return [];
  }
};

export async function importJobsNestedData(csvContent: string) {
  console.log('Starting jobs nested data import...');
  
  const results = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  const rows = results.data as any[];
  console.log(`Processing ${rows.length} job rows...`);

  let laborInserted = 0;
  let partsInserted = 0;
  let feesInserted = 0;
  let discountsInserted = 0;
  const errors: string[] = [];

  // Process in batches
  const batchSize = 50;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(rows.length / batchSize)}...`);

    for (const row of batch) {
      try {
        const jobId = parseInt(row.id);
        
        // First, check if the job exists in tekmetric_jobs
        const { data: jobExists, error: jobCheckError } = await supabase
          .from('tekmetric_jobs')
          .select('id')
          .eq('id', jobId)
          .maybeSingle();

        if (jobCheckError) {
          errors.push(`Job check ${jobId}: ${jobCheckError.message}`);
          continue;
        }

        if (!jobExists) {
          console.log(`Skipping job ${jobId} - not found in tekmetric_jobs table`);
          errors.push(`Job ${jobId}: Job not found in tekmetric_jobs table, skipping nested data`);
          continue;
        }
        
        // Process Labor
        const laborData = parseJsonField(row.labor);
        if (laborData.length > 0) {
          console.log(`Processing ${laborData.length} labor items for job ${jobId}`);
          for (const labor of laborData) {
            try {
              const { data, error } = await supabase
                .from('tekmetric_labor')
                .upsert({
                  id: labor.id,
                  job_id: jobId,
                  name: labor.name || '',
                  rate: labor.rate || 0,
                  hours: labor.hours || 0,
                  complete: labor.complete || false,
                  technician_id: labor.technicianId || null,
                }, { onConflict: 'id' });

              if (error) {
                console.error(`❌ Failed to insert labor ${labor.id}:`, error.message);
                errors.push(`Labor ${labor.id}: ${error.message}`);
              } else {
                console.log(`✅ Successfully inserted labor ${labor.id}`);
                laborInserted++;
              }
            } catch (e: any) {
              console.error(`❌ Exception inserting labor ${labor.id}:`, e.message);
              errors.push(`Labor ${labor.id}: ${e.message}`);
            }
          }
        }

        // Process Parts
        const partsData = parseJsonField(row.parts);
        if (partsData.length > 0) {
          console.log(`Processing ${partsData.length} parts for job ${jobId}`);
          for (const part of partsData) {
            try {
              const { data, error } = await supabase
                .from('tekmetric_parts')
                .upsert({
                  id: part.id,
                  job_id: jobId,
                  quantity: part.quantity || 1,
                  brand: part.brand || null,
                  name: part.name || null,
                  part_number: part.partNumber || null,
                  description: part.description || null,
                  cost: part.cost || 0,
                  retail: part.retail || 0,
                  model: part.model || null,
                  width: part.width || null,
                  ratio: part.ratio || null,
                  diameter: part.diameter || null,
                  construction_type: part.constructionType || null,
                  load_index: part.loadIndex || null,
                  speed_rating: part.speedRating || null,
                  part_type_id: part.partType?.id || null,
                  part_type_code: part.partType?.code || null,
                  part_type_name: part.partType?.name || null,
                  part_status: part.partStatus?.code || null,
                  dot_numbers: part.dotNumbers || null,
                }, { onConflict: 'id' });

              if (error) {
                console.error(`❌ Failed to insert part ${part.id}:`, error.message);
                errors.push(`Part ${part.id}: ${error.message}`);
              } else {
                console.log(`✅ Successfully inserted part ${part.id}`);
                partsInserted++;
              }
            } catch (e: any) {
              console.error(`❌ Exception inserting part ${part.id}:`, e.message);
              errors.push(`Part ${part.id}: ${e.message}`);
            }
          }
        }

        // Process Fees
        const feesData = parseJsonField(row.fees);
        if (feesData.length > 0) {
          console.log(`Processing ${feesData.length} fees for job ${jobId}`);
          for (const fee of feesData) {
            try {
              const { data, error } = await supabase
                .from('tekmetric_fees')
                .upsert({
                  id: fee.id,
                  job_id: jobId,
                  repair_order_id: parseInt(row.repairOrderId) || null,
                  name: fee.name || '',
                  total: fee.total || 0,
                }, { onConflict: 'id' });

              if (error) {
                console.error(`❌ Failed to insert fee ${fee.id}:`, error.message);
                errors.push(`Fee ${fee.id}: ${error.message}`);
              } else {
                console.log(`✅ Successfully inserted fee ${fee.id}`);
                feesInserted++;
              }
            } catch (e: any) {
              console.error(`❌ Exception inserting fee ${fee.id}:`, e.message);
              errors.push(`Fee ${fee.id}: ${e.message}`);
            }
          }
        }

        // Process Discounts
        const discountsData = parseJsonField(row.discounts);
        if (discountsData.length > 0) {
          console.log(`Processing ${discountsData.length} discounts for job ${jobId}`);
          for (const discount of discountsData) {
            try {
              const { data, error } = await supabase
                .from('tekmetric_discounts')
                .upsert({
                  id: discount.id,
                  job_id: jobId,
                  repair_order_id: parseInt(row.repairOrderId) || null,
                  name: discount.name || '',
                  total: discount.total || 0,
                }, { onConflict: 'id' });

              if (error) {
                console.error(`❌ Failed to insert discount ${discount.id}:`, error.message);
                errors.push(`Discount ${discount.id}: ${error.message}`);
              } else {
                console.log(`✅ Successfully inserted discount ${discount.id}`);
                discountsInserted++;
              }
            } catch (e: any) {
              console.error(`❌ Exception inserting discount ${discount.id}:`, e.message);
              errors.push(`Discount ${discount.id}: ${e.message}`);
            }
          }
        }

      } catch (e: any) {
        errors.push(`Job ${row.id}: ${e.message}`);
      }
    }
  }

  console.log('Import completed!');
  console.log(`Labor inserted: ${laborInserted}`);
  console.log(`Parts inserted: ${partsInserted}`);
  console.log(`Fees inserted: ${feesInserted}`);
  console.log(`Discounts inserted: ${discountsInserted}`);
  
  if (errors.length > 0) {
    console.error(`Errors (${errors.length}):`, errors.slice(0, 10));
  }

  return {
    laborInserted,
    partsInserted,
    feesInserted,
    discountsInserted,
    errors: errors.slice(0, 100),
  };
}
