import { supabase } from "@/integrations/supabase/client";
import Papa from 'papaparse';

export async function importSubletsOnlyFromCSV(csvContent: string) {
  console.log("Starting sublets-only import...");
  
  const result = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  const rows = result.data as any[];
  console.log(`Found ${rows.length} repair orders to process for sublets`);

  let subletsInserted = 0;
  let subletItemsInserted = 0;
  const errors: string[] = [];

  const parseJsonField = (field: any) => {
    if (!field || field === '' || field === '[]' || field === 'null') return null;
    try {
      const cleaned = field.replace(/'/g, '"').replace(/True/g, 'true').replace(/False/g, 'false').replace(/None/g, 'null');
      const parsed = JSON.parse(cleaned);
      return Array.isArray(parsed) && parsed.length === 0 ? null : parsed;
    } catch (e) {
      console.error('JSON parse error:', e, 'Field:', field?.substring(0, 100));
      return null;
    }
  };

  // Process in batches
  const batchSize = 10;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    
    for (const row of batch) {
      try {
        console.log(`\n=== Processing RO ${row.id} for sublets ===`);

        // First, check if the repair order exists
        const { data: roExists, error: roCheckError } = await supabase
          .from('tekmetric_repair_orders')
          .select('id')
          .eq('id', parseInt(row.id))
          .maybeSingle();

        if (roCheckError) {
          errors.push(`RO check ${row.id}: ${roCheckError.message}`);
          continue;
        }

        if (!roExists) {
          console.log(`Skipping RO ${row.id} - not found in tekmetric_repair_orders table`);
          errors.push(`RO ${row.id}: Repair order not found, skipping sublets`);
          continue;
        }

        // Insert sublets only
        const sublets = parseJsonField(row.sublets);
        console.log(`  Sublets field raw: ${row.sublets?.substring(0, 100)}...`);
        console.log(`  Parsed sublets:`, sublets);
        
        if (sublets && Array.isArray(sublets) && sublets.length > 0) {
          console.log(`  ✅ Processing ${sublets.length} sublets for RO ${row.id}`);
          
          for (const sublet of sublets) {
            const vendorObj = sublet.vendor || {};
            const subletData = {
              id: sublet.id,
              repair_order_id: parseInt(row.id),
              name: sublet.name || '',
              note: sublet.note || null,
              authorized: sublet.authorized || false,
              authorized_date: sublet.authorizedDate || null,
              selected: sublet.selected || false,
              vendor_id: vendorObj.id || null,
              vendor_name: vendorObj.name || null,
              vendor_nickname: vendorObj.nickname || null,
              vendor_phone: vendorObj.phone || null,
              vendor_website: vendorObj.website || null,
              cost: sublet.cost ? parseFloat(sublet.cost) / 100 : 0,
              price: sublet.price ? parseFloat(sublet.price) / 100 : 0,
            };

            const { error: subletError } = await supabase
              .from('tekmetric_sublets')
              .upsert(subletData, { onConflict: 'id' });

            if (subletError) {
              console.error(`    ❌ Error inserting sublet ${sublet.id}:`, subletError);
              errors.push(`Sublet ${sublet.id}: ${subletError.message}`);
            } else {
              subletsInserted++;
              console.log(`    ✅ Inserted sublet ${sublet.id}`);

              // Insert sublet items
              if (sublet.subletItems && Array.isArray(sublet.subletItems) && sublet.subletItems.length > 0) {
                console.log(`      Processing ${sublet.subletItems.length} sublet items`);
                for (const item of sublet.subletItems) {
                  const itemData = {
                    id: item.id,
                    sublet_id: sublet.id,
                    name: item.name || '',
                    cost: item.cost ? parseFloat(item.cost) / 100 : 0,
                    price: item.price ? parseFloat(item.price) / 100 : 0,
                    complete: item.complete || false,
                  };

                  const { error: itemError } = await supabase
                    .from('tekmetric_sublet_items')
                    .upsert(itemData, { onConflict: 'id' });

                  if (itemError) {
                    console.error(`        ❌ Error inserting sublet item ${item.id}:`, itemError);
                    errors.push(`Sublet item ${item.id}: ${itemError.message}`);
                  } else {
                    subletItemsInserted++;
                    console.log(`        ✅ Inserted sublet item ${item.id}`);
                  }
                }
              }
            }
          }
        }

      } catch (e: any) {
        console.error("Error processing row:", row.id, e);
        errors.push(`RO ${row.id}: ${e.message}`);
      }
    }
    
    console.log(`\n📊 Batch Progress: ${Math.min(i + batchSize, rows.length)}/${rows.length} rows processed`);
  }

  const summary = {
    sublets: subletsInserted,
    subletItems: subletItemsInserted,
    errors: errors.slice(0, 100),
  };

  console.log("Sublets import complete!", summary);
  return summary;
}
