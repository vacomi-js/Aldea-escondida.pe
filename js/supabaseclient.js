// js/supabaseClient.js

const SUPABASE_URL = "https://fmjkuwqxwgqlwpmbwafe.supabase.co";

const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZtamt1d3F4d2dxbHdwbWJ3YWZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1OTgzMjgsImV4cCI6MjA5NDE3NDMyOH0.Akfx2j566sglZI6x96-qZLBDAsXyNxM7QC4wikbEio0";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

export { supabaseClient };
