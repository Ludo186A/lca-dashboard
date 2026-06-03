-- Seed dim_assets (Forex pairs and commodities)
-- Names match asset_mapping.yaml for pipeline compatibility
INSERT INTO dim_assets (asset_name, asset_category) VALUES
('Euro', 'forex'),
('British_Pound', 'forex'),
('Japanese_Yen', 'forex'),
('Australian_Dollar', 'forex'),
('Canadian_Dollar', 'forex'),
('New_Zealand_Dollar', 'forex'),
('Swiss_Franc', 'forex'),
('Euro_GBP', 'forex'),
('Euro_Yen', 'forex'),
('GBP_JPY', 'forex'),
('Gold', 'commodity'),
('Silver', 'commodity'),
('Crude_Oil', 'commodity'),
('Brent_Oil', 'commodity'),
('Natural_Gas', 'commodity');

-- Seed fact_scores (composite scores for each asset)
INSERT INTO fact_scores (asset_id, score_total, conviction_label, narrative, dominant_direction, score_cot, score_valuation, score_trend, score_seasonality)
SELECT 
  a.asset_id,
  CASE 
    WHEN a.asset_name IN ('Euro', 'Gold') THEN 78
    WHEN a.asset_name IN ('British_Pound', 'GBP_JPY') THEN 72
    WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN 28
    WHEN a.asset_name IN ('Canadian_Dollar') THEN 32
    ELSE 55
  END,
  CASE 
    WHEN a.asset_name IN ('Euro', 'Gold') THEN 'HIGH_CONVICTION'
    WHEN a.asset_name IN ('British_Pound', 'GBP_JPY') THEN 'MODERATE'
    WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc', 'Canadian_Dollar') THEN 'LOW'
    ELSE 'NO_EDGE'
  END,
  CASE 
    WHEN a.asset_name = 'Euro' THEN 'Strong bullish confluence: COT positioning shows commercial accumulation + PPP undervaluation suggests 8% upside + positive seasonal bias in Q2'
    WHEN a.asset_name = 'Gold' THEN 'Gold in structural uptrend with risk-off tailwinds. Fed pivot expectations and central bank buying supporting prices.'
    WHEN a.asset_name = 'British_Pound' THEN 'Technical breakout confirmed. BoE hawkish stance supporting GBP. Watch US data for reversal risk.'
    WHEN a.asset_name = 'Japanese_Yen' THEN 'Bearish: BoJ intervention risk elevated. JPY extremely undervalued. COT shows crowded short JPY positioning.'
    WHEN a.asset_name = 'Australian_Dollar' THEN 'Mixed signals. China PMI weakness vs RBA hawkish. Wait for clearer direction.'
    ELSE 'Insufficient confluence for high-conviction trade. Monitor for developing setup.'
  END,
  CASE 
    WHEN a.asset_name IN ('Euro', 'Gold', 'British_Pound', 'GBP_JPY', 'Australian_Dollar') THEN 'BULL'
    WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc', 'Canadian_Dollar') THEN 'BEAR'
    ELSE 'MIXED'
  END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold', 'British_Pound') THEN 75 WHEN a.asset_name IN ('Japanese_Yen', 'Canadian_Dollar') THEN 25 ELSE 50 END,
  CASE WHEN a.asset_name IN ('Euro', 'Australian_Dollar', 'Silver') THEN 80 WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN 30 ELSE 55 END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold', 'GBP_JPY') THEN 85 WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc', 'Canadian_Dollar') THEN 20 ELSE 50 END,
  CASE WHEN a.asset_name IN ('Gold', 'British_Pound', 'Euro_Yen') THEN 70 WHEN a.asset_name IN ('New_Zealand_Dollar', 'Canadian_Dollar') THEN 40 ELSE 60 END
FROM dim_assets a;

-- Seed fact_cot (COT positioning data)
INSERT INTO fact_cot (asset_id, strick_index, commercial_net, lev_money_net, retail_net, open_interest, open_interest_change_1w, open_interest_change_4w, open_interest_change_13w, is_extreme, extreme_type)
SELECT 
  a.asset_id,
  CASE 
    WHEN a.asset_name IN ('Euro', 'Gold', 'British_Pound') THEN 75 + (RANDOM() * 20)::INT
    WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN 15 + (RANDOM() * 20)::INT
    ELSE 40 + (RANDOM() * 30)::INT
  END,
  CASE WHEN a.asset_name = 'Euro' THEN 40000 WHEN a.asset_name = 'British_Pound' THEN 17000 WHEN a.asset_name = 'Gold' THEN 55000 ELSE (-10000 + (RANDOM() * 30000))::INT END,
  CASE WHEN a.asset_name = 'Euro' THEN 80000 WHEN a.asset_name = 'British_Pound' THEN 15000 WHEN a.asset_name = 'Gold' THEN 115000 ELSE (-20000 + (RANDOM() * 50000))::INT END,
  CASE WHEN a.asset_name = 'Euro' THEN -25000 WHEN a.asset_name = 'British_Pound' THEN -8000 WHEN a.asset_name = 'Gold' THEN -45000 ELSE (-5000 + (RANDOM() * 20000))::INT END,
  CASE WHEN a.asset_name = 'Euro' THEN 650000 WHEN a.asset_name = 'British_Pound' THEN 285000 WHEN a.asset_name = 'Gold' THEN 580000 ELSE (150000 + (RANDOM() * 300000))::INT END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold') THEN 2.5 WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN -3.2 ELSE (RANDOM() * 4 - 2)::NUMERIC(10,2) END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold') THEN 8.5 WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN -5.8 ELSE (RANDOM() * 10 - 5)::NUMERIC(10,2) END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold') THEN 15.2 WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN -12.4 ELSE (RANDOM() * 20 - 10)::NUMERIC(10,2) END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold', 'Japanese_Yen') THEN TRUE ELSE FALSE END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold') THEN 'BULLISH_EXTREME' WHEN a.asset_name = 'Japanese_Yen' THEN 'BEARISH_EXTREME' ELSE NULL END
FROM dim_assets a;

-- Seed fact_valuation
INSERT INTO fact_valuation (asset_id, valuation_zscore, extreme_type, benchmark, timeframe)
SELECT 
  a.asset_id,
  CASE 
    WHEN a.asset_name = 'Euro' THEN -1.85
    WHEN a.asset_name = 'British_Pound' THEN -1.20
    WHEN a.asset_name = 'Japanese_Yen' THEN 2.45
    WHEN a.asset_name = 'Australian_Dollar' THEN -1.65
    WHEN a.asset_name = 'Gold' THEN 1.80
    WHEN a.asset_name = 'Canadian_Dollar' THEN 0.95
    WHEN a.asset_name = 'New_Zealand_Dollar' THEN -0.85
    WHEN a.asset_name = 'Swiss_Franc' THEN 1.15
    ELSE (RANDOM() * 4 - 2)::NUMERIC(6,3)
  END,
  CASE 
    WHEN a.asset_name IN ('Euro', 'British_Pound', 'Australian_Dollar') THEN 'UNDERVALUED'
    WHEN a.asset_name IN ('Japanese_Yen', 'Gold', 'Swiss_Franc') THEN 'OVERVALUED'
    ELSE NULL
  END,
  'PPP_20Y',
  '20 Year Average'
FROM dim_assets a;

-- Seed fact_seasonality for current month (April = 4)
INSERT INTO fact_seasonality (asset_id, month, up_frequency_pct, avg_return, confidence_level, window_years, is_current_month)
SELECT 
  a.asset_id,
  4,
  CASE 
    WHEN a.asset_name IN ('Euro', 'Gold') THEN 68.5
    WHEN a.asset_name IN ('British_Pound', 'Australian_Dollar') THEN 62.0
    WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN 42.0
    ELSE 55.0
  END,
  CASE 
    WHEN a.asset_name IN ('Euro', 'British_Pound') THEN 1.25
    WHEN a.asset_name IN ('Gold', 'Silver') THEN 2.85
    WHEN a.asset_name IN ('Japanese_Yen') THEN -0.95
    ELSE 0.45
  END,
  CASE 
    WHEN a.asset_name IN ('Euro', 'Gold') THEN 'HIGH'
    WHEN a.asset_name IN ('British_Pound', 'Australian_Dollar', 'GBP_JPY') THEN 'MODERATE'
    ELSE 'LOW'
  END,
  20,
  TRUE
FROM dim_assets a;

-- Add some historical months for seasonality charts
INSERT INTO fact_seasonality (asset_id, month, up_frequency_pct, avg_return, confidence_level, window_years, is_current_month)
SELECT 
  a.asset_id,
  m.month,
  50 + (RANDOM() * 30)::NUMERIC(5,2),
  (RANDOM() * 4 - 2)::NUMERIC(8,4),
  CASE WHEN RANDOM() > 0.6 THEN 'HIGH' WHEN RANDOM() > 0.3 THEN 'MODERATE' ELSE 'LOW' END,
  20,
  FALSE
FROM dim_assets a
CROSS JOIN (SELECT generate_series(1, 12) AS month) m
WHERE m.month != 4
ON CONFLICT (asset_id, month) DO NOTHING;

-- Seed fact_trend
INSERT INTO fact_trend (asset_id, signal_5d, signal_10d, signal_20d, signal_50d)
SELECT 
  a.asset_id,
  CASE WHEN a.asset_name IN ('Euro', 'Gold', 'British_Pound') THEN 1 WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN -1 ELSE 0 END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold', 'British_Pound', 'GBP_JPY') THEN 1 WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc', 'Canadian_Dollar') THEN -1 ELSE 0 END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold', 'British_Pound', 'GBP_JPY', 'Australian_Dollar') THEN 1 WHEN a.asset_name IN ('Japanese_Yen', 'Swiss_Franc') THEN -1 ELSE 0 END,
  CASE WHEN a.asset_name IN ('Euro', 'Gold') THEN 1 WHEN a.asset_name IN ('Japanese_Yen') THEN -1 ELSE 0 END
FROM dim_assets a;

-- Seed fact_supply_demand_zones
INSERT INTO fact_supply_demand_zones (asset_id, zone_type, direction, proximal_price, distal_price, formed_date, is_active)
VALUES
-- Euro zones
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Euro'), 'DEMAND', 'BULL', 1.0750, 1.0700, '2026-04-01', TRUE),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Euro'), 'DEMAND', 'BULL', 1.0650, 1.0620, '2026-03-15', TRUE),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Euro'), 'SUPPLY', 'BEAR', 1.0950, 1.0900, '2026-03-28', TRUE),
-- Gold zones
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Gold'), 'DEMAND', 'BULL', 2280.00, 2250.00, '2026-04-05', TRUE),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Gold'), 'DEMAND', 'BULL', 2200.00, 2180.00, '2026-03-20', TRUE),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Gold'), 'SUPPLY', 'BEAR', 2400.00, 2380.00, '2026-04-10', TRUE),
-- British_Pound zones
((SELECT asset_id FROM dim_assets WHERE asset_name = 'British_Pound'), 'DEMAND', 'BULL', 1.2580, 1.2550, '2026-04-02', TRUE),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'British_Pound'), 'SUPPLY', 'BEAR', 1.2780, 1.2750, '2026-03-25', TRUE),
-- Japanese_Yen zones
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Japanese_Yen'), 'SUPPLY', 'BEAR', 151.50, 151.00, '2026-04-08', TRUE),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Japanese_Yen'), 'DEMAND', 'BULL', 147.00, 146.50, '2026-03-18', TRUE);

-- Seed fact_signals (POC, VAH, VAL for Volume Profile)
INSERT INTO fact_signals (asset_id, signal_type, value, notes)
VALUES
-- Euro Volume Profile
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Euro'), 'POC', 1.0820, 'Point of Control - highest volume node'),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Euro'), 'VAH', 1.0885, 'Value Area High - upper boundary'),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Euro'), 'VAL', 1.0755, 'Value Area Low - lower boundary'),
-- Gold Volume Profile
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Gold'), 'POC', 2325.00, 'Point of Control - highest volume node'),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Gold'), 'VAH', 2365.00, 'Value Area High - upper boundary'),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Gold'), 'VAL', 2285.00, 'Value Area Low - lower boundary'),
-- British_Pound Volume Profile
((SELECT asset_id FROM dim_assets WHERE asset_name = 'British_Pound'), 'POC', 1.2650, 'Point of Control - highest volume node'),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'British_Pound'), 'VAH', 1.2720, 'Value Area High - upper boundary'),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'British_Pound'), 'VAL', 1.2580, 'Value Area Low - lower boundary'),
-- Japanese_Yen Volume Profile
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Japanese_Yen'), 'POC', 149.50, 'Point of Control - highest volume node'),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Japanese_Yen'), 'VAH', 150.80, 'Value Area High - upper boundary'),
((SELECT asset_id FROM dim_assets WHERE asset_name = 'Japanese_Yen'), 'VAL', 148.20, 'Value Area Low - lower boundary');

-- Seed fact_roro (Risk-On/Risk-Off market regime)
INSERT INTO fact_roro (z_roro, regime, date)
VALUES 
(1.25, 'RISK_ON', CURRENT_DATE),
(0.85, 'RISK_ON', CURRENT_DATE - INTERVAL '1 day'),
(0.15, 'NEUTRAL', CURRENT_DATE - INTERVAL '2 days'),
(-0.65, 'RISK_OFF', CURRENT_DATE - INTERVAL '3 days'),
(-1.10, 'RISK_OFF', CURRENT_DATE - INTERVAL '4 days'),
(-0.45, 'RISK_OFF', CURRENT_DATE - INTERVAL '5 days'),
(0.25, 'NEUTRAL', CURRENT_DATE - INTERVAL '6 days'),
(0.95, 'RISK_ON', CURRENT_DATE - INTERVAL '7 days');
