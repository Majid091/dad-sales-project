import { supabase } from "@/integrations/supabase/client";
import Papa from 'papaparse';

export async function importRepairOrdersFromCSV(csvContent: string) {
  console.log("Starting repair orders import...");
  
  const result = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  const rows = result.data as any[];
  console.log(`Found ${rows.length} repair orders to import`);

  let inserted = 0;
  let errors = 0;

  // Process in batches of 50
  const batchSize = 50;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    
    const repairOrders = batch.map(row => {
      try {
        // Parse status object
        const statusObj = row.repairOrderStatus ? JSON.parse(row.repairOrderStatus.replace(/'/g, '"').replace(/True/g, 'true').replace(/False/g, 'false')) : null;
        const labelObj = row.repairOrderLabel ? JSON.parse(row.repairOrderLabel.replace(/'/g, '"').replace(/True/g, 'true').replace(/False/g, 'false')) : null;
        const customLabelObj = row.repairOrderCustomLabel ? JSON.parse(row.repairOrderCustomLabel.replace(/'/g, '"').replace(/True/g, 'true').replace(/False/g, 'false')) : null;

        return {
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
      } catch (e) {
        console.error("Error parsing row:", row.id, e);
        errors++;
        return null;
      }
    }).filter(Boolean);

    if (repairOrders.length > 0) {
      const { error } = await supabase
        .from('tekmetric_repair_orders')
        .upsert(repairOrders, { 
          onConflict: 'id',
          ignoreDuplicates: false 
        });

      if (error) {
        console.error(`Batch ${i / batchSize + 1} error:`, error);
        errors += repairOrders.length;
      } else {
        inserted += repairOrders.length;
        console.log(`Batch ${i / batchSize + 1}: Inserted ${repairOrders.length} repair orders`);
      }
    }
  }

  console.log(`Import complete! Inserted: ${inserted}, Errors: ${errors}`);
  return { inserted, errors };
}
