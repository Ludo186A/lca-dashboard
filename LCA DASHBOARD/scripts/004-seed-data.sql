-- Seed dim_assets (Forex pairs and commodities)
INSERT INTO dim_assets (symbol, name, asset_class, base_currency, quote_currency) VALUES
('EURUSD', 'Euro / US Dollar', 'forex', 'EUR', 'USD'),
('GBPUSD', 'British Pound / US Dollar', 'forex', 'GBP', 'USD'),
('USDJPY', 'US Dollar / Japanese Yen', 'forex', 'USD', 'JPY'),
('AUDUSD', 'Australian Dollar / US Dollar', 'forex', 'AUD', 'USD'),
('USDCAD', 'US Dollar / Canadian Dollar', 'forex', 'USD', 'CAD'),
('NZDUSD', 'New Zealand Dollar / US Dollar', 'forex', 'NZD', 'USD'),
('USDCHF', 'US Dollar / Swiss Franc', 'forex', 'USD', 'CHF'),
('EURGBP', 'Euro / British Pound', 'forex', 'EUR', 'GBP'),
('EURJPY', 'Euro / Japanese Yen', 'forex', 'EUR', 'JPY'),
('GBPJPY', 'British Pound / Japanese Yen', 'forex', 'GBP', 'JPY'),
('XAUUSD', 'Gold / US Dollar', 'commodity', 'XAU', 'USD'),
('XAGUSD', 'Silver / US Dollar', 'commodity', 'XAG', 'USD'),
('WTIUSD', 'WTI Crude Oil', 'commodity', 'WTI', 'USD'),
('BRENTUSD', 'Brent Crude Oil', 'commodity', 'BRENT', 'USD'),
('NATGASUSD', 'Natural Gas', 'commodity', 'NATGAS', 'USD');

-- Seed fact_scores (composite scores for each asset)
INSERT INTO fact_scores (asset_id, score_date, cot_score, valuation_score, seasonality_score, trend_score, composite_score, bias)
SELECT 
  a.id,
  CURRENT_DATE,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD') THEN 75
    WHEN a.symbol IN ('USDJPY', 'USDCAD') THEN 25
    ELSE 50
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'XAGUSD') THEN 80
    WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN 30
    ELSE 55
  END,
  CASE 
    WHEN a.symbol IN ('XAUUSD', 'GBPUSD', 'EURJPY') THEN 70
    WHEN a.symbol IN ('NZDUSD', 'USDCAD') THEN 40
    ELSE 60
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD', 'GBPJPY') THEN 85
    WHEN a.symbol IN ('USDJPY', 'USDCHF', 'USDCAD') THEN 20
    ELSE 50
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD') THEN 78
    WHEN a.symbol IN ('GBPUSD', 'GBPJPY') THEN 72
    WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN 28
    WHEN a.symbol IN ('USDCAD') THEN 32
    ELSE 55
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD', 'GBPJPY', 'AUDUSD') THEN 'bullish'
    WHEN a.symbol IN ('USDJPY', 'USDCHF', 'USDCAD') THEN 'bearish'
    ELSE 'neutral'
  END
FROM dim_assets a;

-- Seed fact_cot (COT positioning data)
INSERT INTO fact_cot (asset_id, report_date, commercial_long, commercial_short, commercial_net, non_commercial_long, non_commercial_short, non_commercial_net, open_interest, net_change_weekly, percentile_rank)
SELECT 
  a.id,
  CURRENT_DATE - INTERVAL '3 days',
  CASE WHEN a.symbol = 'EURUSD' THEN 185000 WHEN a.symbol = 'GBPUSD' THEN 95000 WHEN a.symbol = 'XAUUSD' THEN 220000 ELSE 50000 + (RANDOM() * 100000)::INT END,
  CASE WHEN a.symbol = 'EURUSD' THEN 145000 WHEN a.symbol = 'GBPUSD' THEN 78000 WHEN a.symbol = 'XAUUSD' THEN 165000 ELSE 40000 + (RANDOM() * 80000)::INT END,
  CASE WHEN a.symbol = 'EURUSD' THEN 40000 WHEN a.symbol = 'GBPUSD' THEN 17000 WHEN a.symbol = 'XAUUSD' THEN 55000 ELSE -10000 + (RANDOM() * 30000)::INT END,
  CASE WHEN a.symbol = 'EURUSD' THEN 245000 WHEN a.symbol = 'GBPUSD' THEN 125000 WHEN a.symbol = 'XAUUSD' THEN 310000 ELSE 80000 + (RANDOM() * 150000)::INT END,
  CASE WHEN a.symbol = 'EURUSD' THEN 165000 WHEN a.symbol = 'GBPUSD' THEN 110000 WHEN a.symbol = 'XAUUSD' THEN 195000 ELSE 60000 + (RANDOM() * 120000)::INT END,
  CASE WHEN a.symbol = 'EURUSD' THEN 80000 WHEN a.symbol = 'GBPUSD' THEN 15000 WHEN a.symbol = 'XAUUSD' THEN 115000 ELSE -20000 + (RANDOM() * 50000)::INT END,
  CASE WHEN a.symbol = 'EURUSD' THEN 650000 WHEN a.symbol = 'GBPUSD' THEN 285000 WHEN a.symbol = 'XAUUSD' THEN 580000 ELSE 150000 + (RANDOM() * 300000)::INT END,
  CASE WHEN a.symbol IN ('EURUSD', 'XAUUSD') THEN 5000 + (RANDOM() * 10000)::INT WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN -8000 + (RANDOM() * 5000)::INT ELSE -2000 + (RANDOM() * 6000)::INT END,
  CASE WHEN a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD') THEN 70 + (RANDOM() * 25)::INT WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN 15 + (RANDOM() * 20)::INT ELSE 40 + (RANDOM() * 30)::INT END
FROM dim_assets a;

-- Seed fact_valuation
INSERT INTO fact_valuation (asset_id, calc_date, ppp_value, current_price, deviation_pct, fair_value_estimate, valuation_signal)
SELECT 
  a.id,
  CURRENT_DATE,
  CASE 
    WHEN a.symbol = 'EURUSD' THEN 1.1850
    WHEN a.symbol = 'GBPUSD' THEN 1.3200
    WHEN a.symbol = 'USDJPY' THEN 105.50
    WHEN a.symbol = 'AUDUSD' THEN 0.7450
    WHEN a.symbol = 'XAUUSD' THEN 1850.00
    ELSE 1.0000
  END,
  CASE 
    WHEN a.symbol = 'EURUSD' THEN 1.0820
    WHEN a.symbol = 'GBPUSD' THEN 1.2650
    WHEN a.symbol = 'USDJPY' THEN 149.50
    WHEN a.symbol = 'AUDUSD' THEN 0.6580
    WHEN a.symbol = 'XAUUSD' THEN 2340.00
    ELSE 1.0000
  END,
  CASE 
    WHEN a.symbol = 'EURUSD' THEN -8.7
    WHEN a.symbol = 'GBPUSD' THEN -4.2
    WHEN a.symbol = 'USDJPY' THEN 41.7
    WHEN a.symbol = 'AUDUSD' THEN -11.7
    WHEN a.symbol = 'XAUUSD' THEN 26.5
    ELSE 0.0
  END,
  CASE 
    WHEN a.symbol = 'EURUSD' THEN 1.1200
    WHEN a.symbol = 'GBPUSD' THEN 1.2900
    WHEN a.symbol = 'USDJPY' THEN 125.00
    WHEN a.symbol = 'AUDUSD' THEN 0.7000
    WHEN a.symbol = 'XAUUSD' THEN 2100.00
    ELSE 1.0000
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'GBPUSD', 'AUDUSD') THEN 'undervalued'
    WHEN a.symbol IN ('USDJPY', 'XAUUSD') THEN 'overvalued'
    ELSE 'fair'
  END
FROM dim_assets a;

-- Seed fact_seasonality
INSERT INTO fact_seasonality (asset_id, month, historical_return_avg, win_rate, sample_years, current_month_signal)
SELECT 
  a.id,
  EXTRACT(MONTH FROM CURRENT_DATE)::INT,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'GBPUSD') THEN 1.2
    WHEN a.symbol IN ('XAUUSD', 'XAGUSD') THEN 2.5
    WHEN a.symbol IN ('USDJPY') THEN -0.8
    ELSE 0.5
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD') THEN 68.5
    WHEN a.symbol IN ('GBPUSD', 'AUDUSD') THEN 62.0
    WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN 42.0
    ELSE 55.0
  END,
  20,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD') THEN 'bullish'
    WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN 'bearish'
    ELSE 'neutral'
  END
FROM dim_assets a;

-- Seed fact_trend
INSERT INTO fact_trend (asset_id, calc_date, trend_direction, trend_strength, ma_20, ma_50, ma_200, atr_14, rsi_14, macd_signal)
SELECT 
  a.id,
  CURRENT_DATE,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD', 'GBPJPY') THEN 'up'
    WHEN a.symbol IN ('USDJPY', 'USDCHF', 'USDCAD') THEN 'down'
    ELSE 'sideways'
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD') THEN 85
    WHEN a.symbol IN ('GBPUSD', 'GBPJPY') THEN 72
    WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN 68
    ELSE 45
  END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0850 WHEN a.symbol = 'XAUUSD' THEN 2320.00 ELSE 1.0000 END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0780 WHEN a.symbol = 'XAUUSD' THEN 2280.00 ELSE 1.0000 END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0650 WHEN a.symbol = 'XAUUSD' THEN 2050.00 ELSE 1.0000 END,
  CASE WHEN a.symbol = 'EURUSD' THEN 0.0065 WHEN a.symbol = 'XAUUSD' THEN 28.50 ELSE 0.0100 END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD') THEN 62.5
    WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN 38.2
    ELSE 50.0
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD') THEN 'bullish'
    WHEN a.symbol IN ('USDJPY', 'USDCHF') THEN 'bearish'
    ELSE 'neutral'
  END
FROM dim_assets a;

-- Seed fact_supply_demand_zones
INSERT INTO fact_supply_demand_zones (asset_id, zone_type, price_high, price_low, timeframe, strength, times_tested, last_test_date)
SELECT 
  a.id,
  'demand',
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0750 WHEN a.symbol = 'XAUUSD' THEN 2280.00 ELSE 1.0000 END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0700 WHEN a.symbol = 'XAUUSD' THEN 2250.00 ELSE 0.9900 END,
  'daily',
  'strong',
  2,
  CURRENT_DATE - INTERVAL '5 days'
FROM dim_assets a
WHERE a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD', 'AUDUSD');

INSERT INTO fact_supply_demand_zones (asset_id, zone_type, price_high, price_low, timeframe, strength, times_tested, last_test_date)
SELECT 
  a.id,
  'supply',
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0950 WHEN a.symbol = 'XAUUSD' THEN 2380.00 ELSE 1.0200 END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0900 WHEN a.symbol = 'XAUUSD' THEN 2350.00 ELSE 1.0100 END,
  'daily',
  'moderate',
  1,
  CURRENT_DATE - INTERVAL '12 days'
FROM dim_assets a
WHERE a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD', 'USDJPY');

-- Seed fact_signals
INSERT INTO fact_signals (asset_id, signal_date, signal_type, entry_price, stop_loss, take_profit_1, take_profit_2, risk_reward_ratio, confidence_score, status, notes)
SELECT 
  a.id,
  CURRENT_DATE,
  CASE WHEN a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD') THEN 'long' ELSE 'short' END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0820 WHEN a.symbol = 'XAUUSD' THEN 2340.00 WHEN a.symbol = 'GBPUSD' THEN 1.2650 ELSE 149.50 END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0750 WHEN a.symbol = 'XAUUSD' THEN 2300.00 WHEN a.symbol = 'GBPUSD' THEN 1.2580 ELSE 151.00 END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.0920 WHEN a.symbol = 'XAUUSD' THEN 2400.00 WHEN a.symbol = 'GBPUSD' THEN 1.2750 ELSE 147.50 END,
  CASE WHEN a.symbol = 'EURUSD' THEN 1.1000 WHEN a.symbol = 'XAUUSD' THEN 2450.00 WHEN a.symbol = 'GBPUSD' THEN 1.2850 ELSE 145.00 END,
  CASE WHEN a.symbol IN ('EURUSD', 'XAUUSD') THEN 2.5 ELSE 2.0 END,
  CASE WHEN a.symbol IN ('EURUSD', 'XAUUSD') THEN 85 WHEN a.symbol = 'GBPUSD' THEN 78 ELSE 72 END,
  'active',
  CASE 
    WHEN a.symbol = 'EURUSD' THEN 'Strong bullish confluence: COT positioning + undervaluation + seasonal tailwind'
    WHEN a.symbol = 'XAUUSD' THEN 'Risk-off environment favoring gold. Watch for Fed commentary.'
    WHEN a.symbol = 'GBPUSD' THEN 'Technical breakout above key resistance. BoE hawkish bias.'
    ELSE 'Counter-trend opportunity. Monitor closely.'
  END
FROM dim_assets a
WHERE a.symbol IN ('EURUSD', 'XAUUSD', 'GBPUSD', 'USDJPY');

-- Seed fact_roro (Risk-On/Risk-Off market regime)
INSERT INTO fact_roro (calc_date, regime, vix_level, vix_change, dxy_level, dxy_change, spx_change, us10y_yield, yield_curve_slope, regime_confidence, key_drivers)
VALUES 
(CURRENT_DATE, 'risk_on', 14.5, -2.3, 104.25, -0.45, 1.2, 4.35, 0.15, 72, 'Improving economic data, dovish Fed expectations, strong earnings'),
(CURRENT_DATE - INTERVAL '1 day', 'risk_on', 16.8, -1.1, 104.70, -0.22, 0.8, 4.38, 0.12, 68, 'Continued equity strength, stable yields'),
(CURRENT_DATE - INTERVAL '2 days', 'neutral', 17.9, 0.5, 104.92, 0.15, -0.3, 4.40, 0.10, 55, 'Mixed signals ahead of economic data releases'),
(CURRENT_DATE - INTERVAL '3 days', 'risk_off', 18.4, 1.8, 105.10, 0.55, -1.1, 4.42, 0.08, 65, 'Geopolitical concerns, hawkish central bank rhetoric'),
(CURRENT_DATE - INTERVAL '4 days', 'risk_off', 16.6, 0.3, 104.55, 0.20, -0.5, 4.38, 0.10, 58, 'Cautious positioning ahead of key events');
