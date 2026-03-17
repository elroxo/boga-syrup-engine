/*
  # Add Batch Size Tracking to Syrups

  1. Changes
    - Add `batch_size` column to `syrups` table
      - Stores the size of one bottle/container (e.g., 24 ounces, 1 liter)
      - Allows quick "use bottle" functionality without manual entry
      - Nullable to maintain backward compatibility with existing data
      - Defaults to 0 for new entries
  
  2. Notes
    - Existing syrups will have batch_size set to 0
    - Users can update batch_size for each syrup individually
    - The app will use this value for one-click bottle usage tracking
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'syrups' AND column_name = 'batch_size'
  ) THEN
    ALTER TABLE syrups ADD COLUMN batch_size real DEFAULT 0 NOT NULL;
  END IF;
END $$;