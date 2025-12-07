-- ============================================
-- TRAINING ANALYZER - Schema Database Supabase
-- Esegui questo script nel SQL Editor di Supabase
-- ============================================

-- Tabella impostazioni utente (contiene API key OpenAI criptata)
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  openai_api_key_encrypted TEXT,
  preferred_model TEXT DEFAULT 'gpt-4o-mini',
  garmin_connected BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Tabella file GPX salvati
-- Contiene sia il contenuto raw GPX che le metriche calcolate
CREATE TABLE IF NOT EXISTS gpx_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  activity_name TEXT,
  activity_type TEXT,
  gpx_content TEXT NOT NULL,
  total_distance NUMERIC,
  total_time INTEGER,
  avg_pace NUMERIC,
  max_pace NUMERIC,
  avg_hr INTEGER,
  max_hr INTEGER,
  calories INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabella chat (ultime 10 per utente vengono mantenute)
CREATE TABLE IF NOT EXISTS chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  gpx_file_id UUID REFERENCES gpx_files(id) ON DELETE SET NULL,
  title TEXT,
  messages JSONB DEFAULT '[]'::jsonb,
  analysis_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indici per migliorare le performance delle query
CREATE INDEX IF NOT EXISTS idx_gpx_files_user ON gpx_files(user_id);
CREATE INDEX IF NOT EXISTS idx_gpx_files_created ON gpx_files(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chats_user ON chats(user_id);
CREATE INDEX IF NOT EXISTS idx_chats_gpx ON chats(gpx_file_id);
CREATE INDEX IF NOT EXISTS idx_chats_created ON chats(created_at DESC);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- Ogni utente può vedere/modificare solo i propri dati
-- ============================================

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE gpx_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;

-- Policy per user_settings
CREATE POLICY "Users can view own settings" ON user_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" ON user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" ON user_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- Policy per gpx_files
CREATE POLICY "Users can view own gpx files" ON gpx_files
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own gpx files" ON gpx_files
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own gpx files" ON gpx_files
  FOR DELETE USING (auth.uid() = user_id);

-- Policy per chats
CREATE POLICY "Users can view own chats" ON chats
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chats" ON chats
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own chats" ON chats
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own chats" ON chats
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- COMMENTI TABELLE (documentazione)
-- ============================================

COMMENT ON TABLE user_settings IS 'Impostazioni utente: API key OpenAI (criptata), modello preferito, stato connessione Garmin';
COMMENT ON TABLE gpx_files IS 'File GPX caricati dagli utenti con metriche precalcolate';
COMMENT ON TABLE chats IS 'Conversazioni con AI associate ai file GPX. Limite 10 chat per utente.';

COMMENT ON COLUMN user_settings.openai_api_key_encrypted IS 'API Key OpenAI criptata con AES';
COMMENT ON COLUMN gpx_files.gpx_content IS 'Contenuto XML completo del file GPX';
COMMENT ON COLUMN gpx_files.avg_pace IS 'Passo medio in secondi per km';
COMMENT ON COLUMN chats.messages IS 'Array JSON dei messaggi [{role, content, timestamp}]';
