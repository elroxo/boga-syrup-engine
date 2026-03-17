/*
  # BOGA Coffee Shop Syrup Engine Database Schema

  ## Overview
  Creates tables for managing syrup inventory, tracking usage, and storing user settings.

  ## New Tables
  
  ### `settings`
  - `id` (uuid, primary key) - Unique identifier
  - `user_id` (uuid) - User identifier for multi-user support
  - `measurement_unit` (text) - Selected unit (liters, gallons, bottles)
  - `yellow_threshold` (numeric) - Warning level threshold
  - `red_threshold` (numeric) - Critical level threshold
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### `syrups`
  - `id` (uuid, primary key) - Unique identifier
  - `name` (text) - Syrup name
  - `current_level` (numeric) - Current inventory level
  - `recipe` (text) - Recipe information
  - `instructions` (text) - Usage instructions
  - `last_update_notes` (text) - Notes from last update
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### `usage_logs`
  - `id` (uuid, primary key) - Unique identifier
  - `syrup_id` (uuid, foreign key) - References syrups table
  - `amount_used` (numeric) - Amount of syrup used
  - `level_after` (numeric) - Level after usage
  - `notes` (text) - Optional usage notes
  - `logged_at` (timestamptz) - When usage was logged

  ## Security
  - Enable RLS on all tables
  - Add policies for authenticated users to manage their own data
  - Public access for demo purposes (can be restricted later)

  ## Important Notes
  1. All numeric values use the measurement unit defined in settings
  2. Usage logs track historical data for reporting and forecasting
  3. Timestamps use timestamptz for timezone awareness
*/

-- Create settings table
CREATE TABLE IF NOT EXISTS settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT gen_random_uuid(),
  measurement_unit text DEFAULT 'liters' NOT NULL,
  yellow_threshold numeric DEFAULT 2.0 NOT NULL,
  red_threshold numeric DEFAULT 1.0 NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create syrups table
CREATE TABLE IF NOT EXISTS syrups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  current_level numeric DEFAULT 0 NOT NULL,
  recipe text DEFAULT '',
  instructions text DEFAULT '',
  last_update_notes text DEFAULT '',
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create usage_logs table
CREATE TABLE IF NOT EXISTS usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  syrup_id uuid NOT NULL REFERENCES syrups(id) ON DELETE CASCADE,
  amount_used numeric NOT NULL,
  level_after numeric NOT NULL,
  notes text DEFAULT '',
  logged_at timestamptz DEFAULT now() NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_usage_logs_syrup_id ON usage_logs(syrup_id);
CREATE INDEX IF NOT EXISTS idx_usage_logs_logged_at ON usage_logs(logged_at);

-- Enable Row Level Security
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE syrups ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for settings (allowing public access for demo)
CREATE POLICY "Allow public read access to settings"
  ON settings FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert access to settings"
  ON settings FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update access to settings"
  ON settings FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to settings"
  ON settings FOR DELETE
  USING (true);

-- Create RLS policies for syrups (allowing public access for demo)
CREATE POLICY "Allow public read access to syrups"
  ON syrups FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert access to syrups"
  ON syrups FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update access to syrups"
  ON syrups FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to syrups"
  ON syrups FOR DELETE
  USING (true);

-- Create RLS policies for usage_logs (allowing public access for demo)
CREATE POLICY "Allow public read access to usage_logs"
  ON usage_logs FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert access to usage_logs"
  ON usage_logs FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update access to usage_logs"
  ON usage_logs FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to usage_logs"
  ON usage_logs FOR DELETE
  USING (true);

-- Insert default settings
INSERT INTO settings (measurement_unit, yellow_threshold, red_threshold)
VALUES ('liters', 2.0, 1.0)
ON CONFLICT DO NOTHING;