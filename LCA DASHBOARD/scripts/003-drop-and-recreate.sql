-- Drop existing tables and recreate with correct schema
DROP TABLE IF EXISTS fact_roro CASCADE;
DROP TABLE IF EXISTS fact_signals CASCADE;
DROP TABLE IF EXISTS fact_supply_demand_zones CASCADE;
DROP TABLE IF EXISTS fact_trend CASCADE;
DROP TABLE IF EXISTS fact_seasonality CASCADE;
DROP TABLE IF EXISTS fact_valuation CASCADE;
DROP TABLE IF EXISTS fact_cot CASCADE;
DROP TABLE IF EXISTS fact_scores CASCADE;
DROP TABLE IF EXISTS dim_assets CASCADE;

-- Dimension table for assets
CREATE TABLE dim_assets (
  asset_id SERIAL PRIMARY KEY,
  asset_name VARCHAR(50) UNIQUE NOT NULL,
  asset_category VARCHAR(20) DEFAULT 'futures',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Fact table for overall scores
CREATE TABLE fact_scores (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER REFERENCES dim_assets(asset_id),
  score_total INTEGER CHECK (score_total >= 0 AND score_total <= 100),
  conviction_label VARCHAR(20) CHECK (conviction_label IN ('HIGH_CONVICTION', 'MODERATE', 'LOW', 'NO_EDGE')),
  narrative TEXT,
  dominant_direction VARCHAR(10) CHECK (dominant_direction IN ('BULL', 'BEAR', 'MIXED')),
  score_cot INTEGER,
  score_valuation INTEGER,
  score_trend INTEGER,
  score_seasonality INTEGER,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(asset_id)
);

-- COT (Commitment of Traders) data
CREATE TABLE fact_cot (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER REFERENCES dim_assets(asset_id),
  strick_index INTEGER CHECK (strick_index >= 0 AND strick_index <= 100),
  commercial_net BIGINT,
  lev_money_net BIGINT,
  retail_net BIGINT,
  open_interest BIGINT,
  open_interest_change_1w NUMERIC(10,2),
  open_interest_change_4w NUMERIC(10,2),
  open_interest_change_13w NUMERIC(10,2),
  is_extreme BOOLEAN DEFAULT FALSE,
  extreme_type VARCHAR(20),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(asset_id)
);

-- Valuation data
CREATE TABLE fact_valuation (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER REFERENCES dim_assets(asset_id),
  valuation_zscore NUMERIC(6,3),
  extreme_type VARCHAR(20),
  benchmark VARCHAR(100),
  timeframe VARCHAR(20),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(asset_id)
);

-- Seasonality data (12 months per asset)
CREATE TABLE fact_seasonality (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER REFERENCES dim_assets(asset_id),
  month INTEGER CHECK (month >= 1 AND month <= 12),
  up_frequency_pct NUMERIC(5,2),
  avg_return NUMERIC(8,4),
  confidence_level VARCHAR(20),
  window_years INTEGER DEFAULT 20,
  is_current_month BOOLEAN DEFAULT FALSE,
  UNIQUE(asset_id, month)
);

-- Trend signals
CREATE TABLE fact_trend (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER REFERENCES dim_assets(asset_id),
  signal_5d INTEGER CHECK (signal_5d IN (-1, 0, 1)),
  signal_10d INTEGER CHECK (signal_10d IN (-1, 0, 1)),
  signal_20d INTEGER CHECK (signal_20d IN (-1, 0, 1)),
  signal_50d INTEGER CHECK (signal_50d IN (-1, 0, 1)),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(asset_id)
);

-- Supply and Demand zones
CREATE TABLE fact_supply_demand_zones (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER REFERENCES dim_assets(asset_id),
  zone_type VARCHAR(20) CHECK (zone_type IN ('SUPPLY', 'DEMAND')),
  direction VARCHAR(10),
  proximal_price NUMERIC(15,5),
  distal_price NUMERIC(15,5),
  formed_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Volume Profile and other signals
CREATE TABLE fact_signals (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER REFERENCES dim_assets(asset_id),
  signal_type VARCHAR(50),
  value NUMERIC(15,5),
  notes TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- RORO (Risk-On/Risk-Off) data
CREATE TABLE fact_roro (
  id SERIAL PRIMARY KEY,
  z_roro NUMERIC(6,3),
  regime VARCHAR(20) CHECK (regime IN ('RISK_ON', 'RISK_OFF', 'NEUTRAL')),
  date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_fact_scores_asset ON fact_scores(asset_id);
CREATE INDEX idx_fact_cot_asset ON fact_cot(asset_id);
CREATE INDEX idx_fact_valuation_asset ON fact_valuation(asset_id);
CREATE INDEX idx_fact_seasonality_asset ON fact_seasonality(asset_id);
CREATE INDEX idx_fact_trend_asset ON fact_trend(asset_id);
CREATE INDEX idx_fact_sd_zones_asset ON fact_supply_demand_zones(asset_id);
CREATE INDEX idx_fact_signals_asset ON fact_signals(asset_id);
CREATE INDEX idx_fact_roro_date ON fact_roro(date);
