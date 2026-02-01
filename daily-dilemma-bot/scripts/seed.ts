/**
 * Seed script to load dilemmas from JSON file into Supabase
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
config({ path: resolve(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Error: Missing SUPABASE_URL or SUPABASE_SERVICE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

interface DilemmaInput {
  id: number;
  option_a: string;
  option_b: string;
  category: string;
  difficulty: string;
  source: string;
}

async function seedDilemmas() {
  try {
    // Read dilemmas from JSON file
    const dilemmasPath = resolve(__dirname, '../../dilemmas.json');
    console.log(`Reading dilemmas from: ${dilemmasPath}`);

    const fileContent = readFileSync(dilemmasPath, 'utf-8');
    const dilemmas: DilemmaInput[] = JSON.parse(fileContent);

    console.log(`Found ${dilemmas.length} dilemmas to seed`);

    // Clear existing dilemmas (optional - comment out if you want to keep existing)
    console.log('Clearing existing dilemmas...');
    const { error: deleteError } = await supabase.from('dilemmas').delete().not('id', 'is', null);

    if (deleteError) {
      console.error('Error clearing existing dilemmas:', deleteError);
      // Continue anyway
    }

    // Insert dilemmas in batches
    const batchSize = 10;
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < dilemmas.length; i += batchSize) {
      const batch = dilemmas.slice(i, i + batchSize);

      const { data, error } = await supabase
        .from('dilemmas')
        .insert(
          batch.map((d) => ({
            option_a: d.option_a,
            option_b: d.option_b,
            category: d.category,
            // Note: date field is NOT set here - it will be NULL until scheduled
          }))
        )
        .select();

      if (error) {
        console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        errorCount += batch.length;
      } else {
        successCount += data?.length || 0;
        console.log(`Batch ${i / batchSize + 1} inserted: ${data?.length} dilemmas`);
      }
    }

    console.log('\n✅ Seeding complete!');
    console.log(`   Successfully inserted: ${successCount} dilemmas`);
    console.log(`   Errors: ${errorCount} dilemmas`);

    // Set the first dilemma as today's active dilemma
    const today = new Date().toISOString().split('T')[0];

    const { data: firstDilemma } = await supabase
      .from('dilemmas')
      .select('id')
      .is('date', null)
      .limit(1)
      .single();

    if (firstDilemma) {
      await supabase
        .from('dilemmas')
        .update({ date: today })
        .eq('id', firstDilemma.id);

      console.log(`\n🎯 Set dilemma ${firstDilemma.id} as today's active dilemma`);
    }
  } catch (error) {
    console.error('Fatal error during seeding:', error);
    process.exit(1);
  }
}

// Run seeding
seedDilemmas()
  .then(() => {
    console.log('\n🎉 Seeding finished successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  });
