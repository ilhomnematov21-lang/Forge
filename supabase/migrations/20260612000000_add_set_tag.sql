-- Additive migration: add tag column to workout_sets
-- Run this in Supabase Dashboard → SQL Editor before building
--
-- Tags: normal (default) | warmup | failure | dropset

ALTER TABLE workout_sets
  ADD COLUMN IF NOT EXISTS tag TEXT NOT NULL DEFAULT 'normal'
  CHECK (tag IN ('normal', 'warmup', 'failure', 'dropset'));
