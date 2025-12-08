-- Schema per analisi sprint
-- Esegui questo SQL nella console SQL di Supabase

CREATE TABLE IF NOT EXISTS sprint_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gpx_file_id UUID REFERENCES gpx_files(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    time_view INTEGER DEFAULT 10,
    delta_speed DECIMAL(5,4) DEFAULT 0.1,
    sprints JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indici per performance
CREATE INDEX IF NOT EXISTS idx_sprint_analyses_gpx_file ON sprint_analyses(gpx_file_id);
CREATE INDEX IF NOT EXISTS idx_sprint_analyses_user ON sprint_analyses(user_id);

-- RLS Policies
ALTER TABLE sprint_analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sprint analyses"
    ON sprint_analyses FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sprint analyses"
    ON sprint_analyses FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sprint analyses"
    ON sprint_analyses FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sprint analyses"
    ON sprint_analyses FOR DELETE
    USING (auth.uid() = user_id);
