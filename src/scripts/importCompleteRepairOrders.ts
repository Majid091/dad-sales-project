import { supabase } from "@/integrations/supabase/client";
import Papa from 'papaparse';

export async function importCompleteRepairOrdersFromCSV(csvContent: string) {
  console.log("Starting complete repair orders import with nested data...");
  
  const result = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  const rows = result.data as any[];
  console.log(`Found ${rows.length} repair orders to import`);

  let roInserted = 0;
  let jobsInserted = 0;
  let laborInserted = 0;
  let partsInserted = 0;
  let subletsInserted = 0;
  let feesInserted = 0;
  let discountsInserted = 0;
  let concernsInserted = 0;
  let errors = 0;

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
        console.log(`\n=== Processing RO ${row.id} ===`);
        // Parse status, label objects
        const statusObj = parseJsonField(row.repairOrderStatus);
        const labelObj = parseJsonField(row.repairOrderLabel);
        const customLabelObj = parseJsonField(row.repairOrderCustomLabel);

        // Insert repair order
        const repairOrder = {
          id: parseInt(row.id),
          shop_id: parseInt(row.shopId),
          repair_order_number: parseInt(row.repairOrderNumber),
          customer_id: row.customerId ? parseInt(row.customerId) : null,
          vehicle_id: row.vehicleId ? parseInt(row.vehicleId) : null,
          technician_id: row.technicianId ? parseInt(row.technicianId) : null,
          service_writer_id: row.serviceWriterId ? parseInt(row.serviceWriterId) : null,
          status_id: statusObj?.id || null,
          status_name: statusObj?.name || null,
          status_code: statusObj?.code || null,
          label_id: labelObj?.id || null,
          label_name: labelObj?.name || null,
          label_code: labelObj?.code || null,
          custom_label_name: customLabelObj?.name || null,
          color: row.color || null,
          keytag: row.keytag || null,
          miles_in: row.milesIn ? parseInt(row.milesIn) : null,
          miles_out: row.milesOut ? parseInt(row.milesOut) : null,
          completed_date: row.completedDate || null,
          posted_date: row.postedDate || null,
          labor_sales: row.laborSales ? parseFloat(row.laborSales) / 100 : 0,
          parts_sales: row.partsSales ? parseFloat(row.partsSales) / 100 : 0,
          sublet_sales: row.subletSales ? parseFloat(row.subletSales) / 100 : 0,
          discount_total: row.discountTotal ? parseFloat(row.discountTotal) / 100 : 0,
          fee_total: row.feeTotal ? parseFloat(row.feeTotal) / 100 : 0,
          taxes: row.taxes ? parseFloat(row.taxes) / 100 : 0,
          amount_paid: row.amountPaid ? parseFloat(row.amountPaid) / 100 : 0,
          total_sales: row.totalSales ? parseFloat(row.totalSales) / 100 : 0,
          created_at_tm: row.createdDate || null,
          updated_at_tm: row.updatedDate || null,
          deleted_at_tm: row.deletedDate || null,
        };

        const { error: roError } = await supabase
          .from('tekmetric_repair_orders')
          .upsert(repairOrder, { onConflict: 'id' });

        if (roError) {
          console.error(`Error inserting RO ${row.id}:`, roError);
          errors++;
          continue;
        }
        roInserted++;
        console.log(`✓ Inserted RO ${row.id}`);

        // Parse and insert jobs
        const jobs = parseJsonField(row.jobs);
        if (jobs && Array.isArray(jobs)) {
          console.log(`  Processing ${jobs.length} jobs for RO ${row.id}`);
          
          for (const job of jobs) {
            const jobData = {
              id: job.id,
              repair_order_id: parseInt(row.id),
              customer_id: job.customerId || null,
              vehicle_id: job.vehicleId || null,
              technician_id: job.technicianId || null,
              name: job.name || '',
              note: job.note || null,
              authorized: job.authorized || false,
              authorized_date: job.authorizedDate || null,
              selected: job.selected || false,
              sort_order: job.sortOrder || null,
              logged_hours: job.loggedHours ? parseFloat(job.loggedHours) : 0,
              labor_hours: job.laborHours ? parseFloat(job.laborHours) : 0,
              labor_total: job.laborTotal ? parseFloat(job.laborTotal) / 100 : 0,
              parts_total: job.partsTotal ? parseFloat(job.partsTotal) / 100 : 0,
              subtotal: job.subtotal ? parseFloat(job.subtotal) / 100 : 0,
              discount_total: job.discountTotal ? parseFloat(job.discountTotal) / 100 : 0,
              fee_total: job.feeTotal ? parseFloat(job.feeTotal) / 100 : 0,
              created_at_tm: job.createdDate || null,
              updated_at_tm: job.updatedDate || null,
            };

            const { error: jobError } = await supabase
              .from('tekmetric_jobs')
              .upsert(jobData, { onConflict: 'id' });

            if (jobError) {
              console.error(`    Error inserting job ${job.id}:`, jobError);
            } else {
              jobsInserted++;
              console.log(`    ✓ Inserted job ${job.id}`);

              // Insert labor items
              if (job.labor && Array.isArray(job.labor) && job.labor.length > 0) {
                console.log(`      Processing ${job.labor.length} labor items`);
                for (const labor of job.labor) {
                  const laborData = {
                    id: labor.id,
                    job_id: job.id,
                    technician_id: labor.technicianId || null,
                    name: labor.name || '',
                    hours: labor.hours ? parseFloat(labor.hours) : 0,
                    rate: labor.rate ? parseFloat(labor.rate) / 100 : 0,
                    complete: labor.complete || false,
                  };

                  const { error: laborError } = await supabase
                    .from('tekmetric_labor')
                    .upsert(laborData, { onConflict: 'id' });

                  if (laborError) {
                    console.error(`        Error inserting labor ${labor.id}:`, laborError);
                  } else {
                    laborInserted++;
                  }
                }
              }

              // Insert parts
              if (job.parts && Array.isArray(job.parts) && job.parts.length > 0) {
                console.log(`      Processing ${job.parts.length} parts`);
                for (const part of job.parts) {
                  const partTypeObj = part.partType || {};
                  const partData = {
                    id: part.id,
                    job_id: job.id,
                    part_type_id: partTypeObj.id || null,
                    part_type_name: partTypeObj.name || null,
                    part_type_code: partTypeObj.code || null,
                    quantity: part.quantity || 1,
                    part_number: part.partNumber || null,
                    name: part.name || null,
                    brand: part.brand || null,
                    description: part.description || null,
                    cost: part.cost ? parseFloat(part.cost) / 100 : 0,
                    retail: part.retail ? parseFloat(part.retail) / 100 : 0,
                    part_status: part.partStatus || null,
                  };

                  const { error: partError } = await supabase
                    .from('tekmetric_parts')
                    .upsert(partData, { onConflict: 'id' });

                  if (partError) {
                    console.error(`        Error inserting part ${part.id}:`, partError);
                  } else {
                    partsInserted++;
                  }
                }
              }
            }
          }
        }

        // Insert sublets
        const sublets = parseJsonField(row.sublets);
        if (sublets && Array.isArray(sublets)) {
          console.log(`  Processing ${sublets.length} sublets for RO ${row.id}`);
          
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
              console.error(`    Error inserting sublet ${sublet.id}:`, subletError);
            } else {
              subletsInserted++;
              console.log(`    ✓ Inserted sublet ${sublet.id}`);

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
                    console.error(`        Error inserting sublet item ${item.id}:`, itemError);
                  } else {
                    console.log(`        ✓ Inserted sublet item ${item.id}`);
                  }
                }
              }
            }
          }
        }

        // Insert fees
        const fees = parseJsonField(row.fees);
        if (fees && Array.isArray(fees)) {
          console.log(`  Processing ${fees.length} fees for RO ${row.id}`);
          
          for (const fee of fees) {
            const feeData = {
              id: fee.id,
              repair_order_id: fee.repairOrderId ? parseInt(fee.repairOrderId) : null,
              job_id: fee.jobId || null,
              name: fee.name || '',
              total: fee.total ? parseFloat(fee.total) / 100 : 0,
            };

            const { error: feeError } = await supabase
              .from('tekmetric_fees')
              .upsert(feeData, { onConflict: 'id' });

            if (feeError) {
              console.error(`    Error inserting fee ${fee.id}:`, feeError);
            } else {
              feesInserted++;
            }
          }
        }

        // Insert discounts
        const discounts = parseJsonField(row.discounts);
        if (discounts && Array.isArray(discounts)) {
          console.log(`  Processing ${discounts.length} discounts for RO ${row.id}`);
          
          for (const discount of discounts) {
            const discountData = {
              id: discount.id,
              repair_order_id: discount.repairOrderId ? parseInt(discount.repairOrderId) : null,
              job_id: discount.jobId || null,
              name: discount.name || '',
              total: discount.total ? parseFloat(discount.total) / 100 : 0,
            };

            const { error: discountError } = await supabase
              .from('tekmetric_discounts')
              .upsert(discountData, { onConflict: 'id' });

            if (discountError) {
              console.error(`    Error inserting discount ${discount.id}:`, discountError);
            } else {
              discountsInserted++;
            }
          }
        }

        // Insert customer concerns
        const concerns = parseJsonField(row.customerConcerns);
        if (concerns && Array.isArray(concerns)) {
          console.log(`  Processing ${concerns.length} customer concerns for RO ${row.id}`);
          
          for (const concern of concerns) {
            const concernData = {
              id: concern.id,
              repair_order_id: parseInt(row.id),
              concern: concern.concern || '',
              tech_comment: concern.techComment || null,
            };

            const { error: concernError } = await supabase
              .from('tekmetric_customer_concerns')
              .upsert(concernData, { onConflict: 'id' });

            if (concernError) {
              console.error(`    Error inserting concern ${concern.id}:`, concernError);
            } else {
              concernsInserted++;
            }
          }
        }

      } catch (e) {
        console.error("Error processing row:", row.id, e);
        errors++;
      }
    }
    
    console.log(`\n📊 Batch Progress: ${Math.min(i + batchSize, rows.length)}/${rows.length} rows processed`);
  }

  const summary = {
    repairOrders: roInserted,
    jobs: jobsInserted,
    labor: laborInserted,
    parts: partsInserted,
    sublets: subletsInserted,
    fees: feesInserted,
    discounts: discountsInserted,
    customerConcerns: concernsInserted,
    errors
  };

  console.log("Import complete!", summary);
  return summary;
}