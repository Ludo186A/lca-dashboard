-- Seed data for LCA Trading Dashboard

-- Insert assets (major forex pairs and commodities)
INSERT INTO dim_assets (symbol, name, asset_class, base_currency, quote_currency) VALUES
('EURUSD', 'Euro / US Dollar', 'forex', 'EUR', 'USD'),
('GBPUSD', 'British Pound / US Dollar', 'forex', 'GBP', 'USD'),
('USDJPY', 'US Dollar / Japanese Yen', 'forex', 'USD', 'JPY'),
('AUDUSD', 'Australian Dollar / US Dollar', 'forex', 'AUD', 'USD'),
('USDCAD', 'US Dollar / Canadian Dollar', 'forex', 'USD', 'CAD'),
('NZDUSD', 'New Zealand Dollar / US Dollar', 'forex', 'NZD', 'USD'),
('USDCHF', 'US Dollar / Swiss Franc', 'forex', 'USD', 'CHF'),
('XAUUSD', 'Gold / US Dollar', 'commodity', 'XAU', 'USD'),
('XAGUSD', 'Silver / US Dollar', 'commodity', 'XAG', 'USD'),
('USOIL', 'Crude Oil WTI', 'commodity', 'OIL', 'USD')
ON CONFLICT (symbol) DO NOTHING;

-- Insert composite scores
INSERT INTO fact_scores (asset_id, score_date, cot_score, valuation_score, seasonality_score, trend_score, composite_score)
SELECT 
  a.id,
  CURRENT_DATE,
  CASE a.symbol
    WHEN 'EURUSD' THEN 72
    WHEN 'GBPUSD' THEN 45
    WHEN 'USDJPY' THEN -38
    WHEN 'AUDUSD' THEN 65
    WHEN 'USDCAD' THEN -52
    WHEN 'NZDUSD' THEN 58
    WHEN 'USDCHF' THEN -25
    WHEN 'XAUUSD' THEN 85
    WHEN 'XAGUSD' THEN 78
    WHEN 'USOIL' THEN 42
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 68
    WHEN 'GBPUSD' THEN 35
    WHEN 'USDJPY' THEN -45
    WHEN 'AUDUSD' THEN 55
    WHEN 'USDCAD' THEN -48
    WHEN 'NZDUSD' THEN 62
    WHEN 'USDCHF' THEN -30
    WHEN 'XAUUSD' THEN 75
    WHEN 'XAGUSD' THEN 70
    WHEN 'USOIL' THEN 38
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 55
    WHEN 'GBPUSD' THEN 40
    WHEN 'USDJPY' THEN -20
    WHEN 'AUDUSD' THEN 70
    WHEN 'USDCAD' THEN -35
    WHEN 'NZDUSD' THEN 45
    WHEN 'USDCHF' THEN -15
    WHEN 'XAUUSD' THEN 80
    WHEN 'XAGUSD' THEN 65
    WHEN 'USOIL' THEN 50
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 78
    WHEN 'GBPUSD' THEN 52
    WHEN 'USDJPY' THEN -55
    WHEN 'AUDUSD' THEN 60
    WHEN 'USDCAD' THEN -62
    WHEN 'NZDUSD' THEN 48
    WHEN 'USDCHF' THEN -40
    WHEN 'XAUUSD' THEN 88
    WHEN 'XAGUSD' THEN 72
    WHEN 'USOIL' THEN 35
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 68
    WHEN 'GBPUSD' THEN 43
    WHEN 'USDJPY' THEN -40
    WHEN 'AUDUSD' THEN 63
    WHEN 'USDCAD' THEN -49
    WHEN 'NZDUSD' THEN 53
    WHEN 'USDCHF' THEN -28
    WHEN 'XAUUSD' THEN 82
    WHEN 'XAGUSD' THEN 71
    WHEN 'USOIL' THEN 41
  END
FROM dim_assets a;

-- Insert COT data
INSERT INTO fact_cot (asset_id, report_date, commercial_long, commercial_short, commercial_net, 
  non_commercial_long, non_commercial_short, non_commercial_net, open_interest, net_change_weekly)
SELECT 
  a.id,
  CURRENT_DATE - INTERVAL '3 days',
  CASE WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 125000 + (random() * 50000)::int ELSE 80000 + (random() * 30000)::int END,
  CASE WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 95000 + (random() * 40000)::int ELSE 110000 + (random() * 35000)::int END,
  CASE WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 25000 + (random() * 15000)::int ELSE -25000 - (random() * 15000)::int END,
  CASE WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 180000 + (random() * 60000)::int ELSE 120000 + (random() * 40000)::int END,
  CASE WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 140000 + (random() * 50000)::int ELSE 160000 + (random() * 50000)::int END,
  CASE WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 35000 + (random() * 20000)::int ELSE -35000 - (random() * 20000)::int END,
  500000 + (random() * 200000)::int,
  CASE WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 2500 + (random() * 5000)::int ELSE -2500 - (random() * 5000)::int END
FROM dim_assets a;

-- Insert valuation data
INSERT INTO fact_valuation (asset_id, valuation_date, ppp_value, current_price, deviation_pct, 
  real_yield_differential, terms_of_trade_index, fair_value_estimate)
SELECT 
  a.id,
  CURRENT_DATE,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.12
    WHEN 'GBPUSD' THEN 1.32
    WHEN 'USDJPY' THEN 125.50
    WHEN 'AUDUSD' THEN 0.72
    WHEN 'USDCAD' THEN 1.28
    WHEN 'NZDUSD' THEN 0.65
    WHEN 'USDCHF' THEN 0.88
    WHEN 'XAUUSD' THEN 1950.00
    WHEN 'XAGUSD' THEN 24.50
    WHEN 'USOIL' THEN 72.00
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.0850
    WHEN 'GBPUSD' THEN 1.2650
    WHEN 'USDJPY' THEN 149.50
    WHEN 'AUDUSD' THEN 0.6580
    WHEN 'USDCAD' THEN 1.3650
    WHEN 'NZDUSD' THEN 0.6120
    WHEN 'USDCHF' THEN 0.8750
    WHEN 'XAUUSD' THEN 2340.00
    WHEN 'XAGUSD' THEN 29.50
    WHEN 'USOIL' THEN 78.50
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN -3.1
    WHEN 'GBPUSD' THEN -4.2
    WHEN 'USDJPY' THEN 19.1
    WHEN 'AUDUSD' THEN -8.6
    WHEN 'USDCAD' THEN 6.6
    WHEN 'NZDUSD' THEN -5.8
    WHEN 'USDCHF' THEN -0.6
    WHEN 'XAUUSD' THEN 20.0
    WHEN 'XAGUSD' THEN 20.4
    WHEN 'USOIL' THEN 9.0
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.25
    WHEN 'GBPUSD' THEN 0.85
    WHEN 'USDJPY' THEN 3.50
    WHEN 'AUDUSD' THEN -0.45
    WHEN 'USDCAD' THEN 0.65
    WHEN 'NZDUSD' THEN -0.25
    WHEN 'USDCHF' THEN 1.80
    WHEN 'XAUUSD' THEN 0.00
    WHEN 'XAGUSD' THEN 0.00
    WHEN 'USOIL' THEN 0.00
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 102.5
    WHEN 'GBPUSD' THEN 98.2
    WHEN 'USDJPY' THEN 95.8
    WHEN 'AUDUSD' THEN 108.5
    WHEN 'USDCAD' THEN 97.2
    WHEN 'NZDUSD' THEN 105.3
    WHEN 'USDCHF' THEN 101.2
    WHEN 'XAUUSD' THEN 100.0
    WHEN 'XAGUSD' THEN 100.0
    WHEN 'USOIL' THEN 100.0
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.1050
    WHEN 'GBPUSD' THEN 1.2850
    WHEN 'USDJPY' THEN 138.00
    WHEN 'AUDUSD' THEN 0.6850
    WHEN 'USDCAD' THEN 1.3200
    WHEN 'NZDUSD' THEN 0.6350
    WHEN 'USDCHF' THEN 0.8650
    WHEN 'XAUUSD' THEN 2100.00
    WHEN 'XAGUSD' THEN 26.50
    WHEN 'USOIL' THEN 75.00
  END
FROM dim_assets a;

-- Insert seasonality data (monthly patterns)
INSERT INTO fact_seasonality (asset_id, month, avg_return, win_rate, sample_years, current_month_bias)
SELECT 
  a.id,
  m.month,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD') AND m.month IN (1, 4, 7, 11) THEN 0.8 + (random() * 0.5)
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD') AND m.month IN (2, 5, 9) THEN -0.6 - (random() * 0.4)
    WHEN a.symbol IN ('XAUUSD', 'XAGUSD') AND m.month IN (1, 8, 9, 12) THEN 1.2 + (random() * 0.8)
    ELSE (random() - 0.5) * 1.5
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD') AND m.month IN (1, 4, 7, 11) THEN 62 + (random() * 10)::int
    WHEN a.symbol IN ('XAUUSD', 'XAGUSD') AND m.month IN (1, 8, 9, 12) THEN 68 + (random() * 12)::int
    ELSE 45 + (random() * 20)::int
  END,
  20,
  CASE 
    WHEN m.month = EXTRACT(MONTH FROM CURRENT_DATE)::int THEN 
      CASE 
        WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'XAUUSD') THEN 'bullish'
        WHEN a.symbol IN ('USDJPY', 'USDCAD', 'USDCHF') THEN 'bearish'
        ELSE 'neutral'
      END
    ELSE NULL
  END
FROM dim_assets a
CROSS JOIN (SELECT generate_series(1, 12) AS month) m;

-- Insert trend data
INSERT INTO fact_trend (asset_id, trend_date, trend_direction, trend_strength, ma_20, ma_50, ma_200, 
  atr_14, momentum_score, price_vs_ma200)
SELECT 
  a.id,
  CURRENT_DATE,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 'bullish'
    WHEN a.symbol IN ('USDJPY', 'USDCAD', 'USDCHF') THEN 'bearish'
    ELSE 'neutral'
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 72
    WHEN 'GBPUSD' THEN 55
    WHEN 'USDJPY' THEN 68
    WHEN 'AUDUSD' THEN 60
    WHEN 'USDCAD' THEN 65
    WHEN 'NZDUSD' THEN 52
    WHEN 'USDCHF' THEN 48
    WHEN 'XAUUSD' THEN 85
    WHEN 'XAGUSD' THEN 78
    WHEN 'USOIL' THEN 45
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.0820
    WHEN 'GBPUSD' THEN 1.2620
    WHEN 'USDJPY' THEN 148.80
    WHEN 'AUDUSD' THEN 0.6550
    WHEN 'USDCAD' THEN 1.3680
    WHEN 'NZDUSD' THEN 0.6100
    WHEN 'USDCHF' THEN 0.8780
    WHEN 'XAUUSD' THEN 2320.00
    WHEN 'XAGUSD' THEN 29.20
    WHEN 'USOIL' THEN 77.80
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.0780
    WHEN 'GBPUSD' THEN 1.2580
    WHEN 'USDJPY' THEN 147.50
    WHEN 'AUDUSD' THEN 0.6520
    WHEN 'USDCAD' THEN 1.3720
    WHEN 'NZDUSD' THEN 0.6080
    WHEN 'USDCHF' THEN 0.8820
    WHEN 'XAUUSD' THEN 2280.00
    WHEN 'XAGUSD' THEN 28.50
    WHEN 'USOIL' THEN 76.50
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.0650
    WHEN 'GBPUSD' THEN 1.2450
    WHEN 'USDJPY' THEN 142.00
    WHEN 'AUDUSD' THEN 0.6420
    WHEN 'USDCAD' THEN 1.3550
    WHEN 'NZDUSD' THEN 0.5980
    WHEN 'USDCHF' THEN 0.8920
    WHEN 'XAUUSD' THEN 2050.00
    WHEN 'XAGUSD' THEN 25.50
    WHEN 'USOIL' THEN 72.00
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 0.0065
    WHEN 'GBPUSD' THEN 0.0085
    WHEN 'USDJPY' THEN 1.25
    WHEN 'AUDUSD' THEN 0.0055
    WHEN 'USDCAD' THEN 0.0072
    WHEN 'NZDUSD' THEN 0.0048
    WHEN 'USDCHF' THEN 0.0058
    WHEN 'XAUUSD' THEN 28.50
    WHEN 'XAGUSD' THEN 0.65
    WHEN 'USOIL' THEN 2.35
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 68
    WHEN 'GBPUSD' THEN 52
    WHEN 'USDJPY' THEN -55
    WHEN 'AUDUSD' THEN 58
    WHEN 'USDCAD' THEN -48
    WHEN 'NZDUSD' THEN 45
    WHEN 'USDCHF' THEN -38
    WHEN 'XAUUSD' THEN 82
    WHEN 'XAGUSD' THEN 75
    WHEN 'USOIL' THEN 42
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.88
    WHEN 'GBPUSD' THEN 1.61
    WHEN 'USDJPY' THEN 5.28
    WHEN 'AUDUSD' THEN 2.49
    WHEN 'USDCAD' THEN 0.74
    WHEN 'NZDUSD' THEN 2.34
    WHEN 'USDCHF' THEN -1.91
    WHEN 'XAUUSD' THEN 14.15
    WHEN 'XAGUSD' THEN 15.69
    WHEN 'USOIL' THEN 9.03
  END
FROM dim_assets a;

-- Insert supply/demand zones
INSERT INTO fact_supply_demand_zones (asset_id, zone_type, price_high, price_low, strength, 
  times_tested, last_test_date, is_active)
SELECT 
  a.id,
  z.zone_type,
  CASE 
    WHEN z.zone_type = 'supply' THEN 
      CASE a.symbol
        WHEN 'EURUSD' THEN 1.0920 + (z.idx * 0.008)
        WHEN 'GBPUSD' THEN 1.2750 + (z.idx * 0.010)
        WHEN 'USDJPY' THEN 151.50 + (z.idx * 1.5)
        WHEN 'AUDUSD' THEN 0.6680 + (z.idx * 0.006)
        WHEN 'USDCAD' THEN 1.3750 + (z.idx * 0.008)
        WHEN 'NZDUSD' THEN 0.6220 + (z.idx * 0.005)
        WHEN 'USDCHF' THEN 0.8850 + (z.idx * 0.006)
        WHEN 'XAUUSD' THEN 2380.00 + (z.idx * 30)
        WHEN 'XAGUSD' THEN 30.50 + (z.idx * 0.8)
        WHEN 'USOIL' THEN 82.00 + (z.idx * 2.5)
      END
    ELSE
      CASE a.symbol
        WHEN 'EURUSD' THEN 1.0780 - (z.idx * 0.008)
        WHEN 'GBPUSD' THEN 1.2550 - (z.idx * 0.010)
        WHEN 'USDJPY' THEN 147.50 - (z.idx * 1.5)
        WHEN 'AUDUSD' THEN 0.6480 - (z.idx * 0.006)
        WHEN 'USDCAD' THEN 1.3550 - (z.idx * 0.008)
        WHEN 'NZDUSD' THEN 0.6020 - (z.idx * 0.005)
        WHEN 'USDCHF' THEN 0.8650 - (z.idx * 0.006)
        WHEN 'XAUUSD' THEN 2300.00 - (z.idx * 30)
        WHEN 'XAGUSD' THEN 28.50 - (z.idx * 0.8)
        WHEN 'USOIL' THEN 75.00 - (z.idx * 2.5)
      END
  END,
  CASE 
    WHEN z.zone_type = 'supply' THEN 
      CASE a.symbol
        WHEN 'EURUSD' THEN 1.0900 + (z.idx * 0.008)
        WHEN 'GBPUSD' THEN 1.2720 + (z.idx * 0.010)
        WHEN 'USDJPY' THEN 150.80 + (z.idx * 1.5)
        WHEN 'AUDUSD' THEN 0.6660 + (z.idx * 0.006)
        WHEN 'USDCAD' THEN 1.3720 + (z.idx * 0.008)
        WHEN 'NZDUSD' THEN 0.6200 + (z.idx * 0.005)
        WHEN 'USDCHF' THEN 0.8830 + (z.idx * 0.006)
        WHEN 'XAUUSD' THEN 2365.00 + (z.idx * 30)
        WHEN 'XAGUSD' THEN 30.20 + (z.idx * 0.8)
        WHEN 'USOIL' THEN 81.00 + (z.idx * 2.5)
      END
    ELSE
      CASE a.symbol
        WHEN 'EURUSD' THEN 1.0750 - (z.idx * 0.008)
        WHEN 'GBPUSD' THEN 1.2520 - (z.idx * 0.010)
        WHEN 'USDJPY' THEN 146.80 - (z.idx * 1.5)
        WHEN 'AUDUSD' THEN 0.6450 - (z.idx * 0.006)
        WHEN 'USDCAD' THEN 1.3520 - (z.idx * 0.008)
        WHEN 'NZDUSD' THEN 0.5990 - (z.idx * 0.005)
        WHEN 'USDCHF' THEN 0.8620 - (z.idx * 0.006)
        WHEN 'XAUUSD' THEN 2280.00 - (z.idx * 30)
        WHEN 'XAGUSD' THEN 28.20 - (z.idx * 0.8)
        WHEN 'USOIL' THEN 74.00 - (z.idx * 2.5)
      END
  END,
  CASE z.idx WHEN 0 THEN 'strong' WHEN 1 THEN 'moderate' ELSE 'weak' END,
  3 - z.idx,
  CURRENT_DATE - (z.idx * 5),
  z.idx < 2
FROM dim_assets a
CROSS JOIN (
  SELECT 'supply' AS zone_type, generate_series(0, 2) AS idx
  UNION ALL
  SELECT 'demand' AS zone_type, generate_series(0, 2) AS idx
) z;

-- Insert trading signals
INSERT INTO fact_signals (asset_id, signal_date, signal_type, direction, entry_price, stop_loss, 
  take_profit_1, take_profit_2, risk_reward_ratio, confidence, status, notes)
SELECT 
  a.id,
  CURRENT_DATE - (s.idx * 3),
  CASE s.idx % 3 WHEN 0 THEN 'cot_extreme' WHEN 1 THEN 'valuation_divergence' ELSE 'trend_alignment' END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN 'long'
    ELSE 'short'
  END,
  CASE a.symbol
    WHEN 'EURUSD' THEN 1.0850
    WHEN 'GBPUSD' THEN 1.2650
    WHEN 'USDJPY' THEN 149.50
    WHEN 'AUDUSD' THEN 0.6580
    WHEN 'USDCAD' THEN 1.3650
    WHEN 'NZDUSD' THEN 0.6120
    WHEN 'USDCHF' THEN 0.8750
    WHEN 'XAUUSD' THEN 2340.00
    WHEN 'XAGUSD' THEN 29.50
    WHEN 'USOIL' THEN 78.50
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN
      CASE a.symbol
        WHEN 'EURUSD' THEN 1.0780
        WHEN 'AUDUSD' THEN 0.6510
        WHEN 'NZDUSD' THEN 0.6050
        WHEN 'XAUUSD' THEN 2300.00
        WHEN 'XAGUSD' THEN 28.80
      END
    ELSE
      CASE a.symbol
        WHEN 'GBPUSD' THEN 1.2720
        WHEN 'USDJPY' THEN 148.00
        WHEN 'USDCAD' THEN 1.3580
        WHEN 'USDCHF' THEN 0.8680
        WHEN 'USOIL' THEN 80.50
      END
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN
      CASE a.symbol
        WHEN 'EURUSD' THEN 1.0950
        WHEN 'AUDUSD' THEN 0.6680
        WHEN 'NZDUSD' THEN 0.6220
        WHEN 'XAUUSD' THEN 2400.00
        WHEN 'XAGUSD' THEN 30.50
      END
    ELSE
      CASE a.symbol
        WHEN 'GBPUSD' THEN 1.2550
        WHEN 'USDJPY' THEN 151.50
        WHEN 'USDCAD' THEN 1.3750
        WHEN 'USDCHF' THEN 0.8850
        WHEN 'USOIL' THEN 76.00
      END
  END,
  CASE 
    WHEN a.symbol IN ('EURUSD', 'AUDUSD', 'NZDUSD', 'XAUUSD', 'XAGUSD') THEN
      CASE a.symbol
        WHEN 'EURUSD' THEN 1.1050
        WHEN 'AUDUSD' THEN 0.6780
        WHEN 'NZDUSD' THEN 0.6320
        WHEN 'XAUUSD' THEN 2480.00
        WHEN 'XAGUSD' THEN 31.50
      END
    ELSE
      CASE a.symbol
        WHEN 'GBPUSD' THEN 1.2450
        WHEN 'USDJPY' THEN 153.00
        WHEN 'USDCAD' THEN 1.3850
        WHEN 'USDCHF' THEN 0.8950
        WHEN 'USOIL' THEN 74.00
      END
  END,
  2.5 + (random() * 1.5),
  70 + (random() * 25)::int,
  CASE s.idx WHEN 0 THEN 'active' WHEN 1 THEN 'pending' ELSE 'closed' END,
  CASE s.idx % 3 
    WHEN 0 THEN 'COT data shows extreme positioning, potential reversal setup'
    WHEN 1 THEN 'Price significantly deviated from fair value estimate'
    ELSE 'All trend indicators aligned with composite score'
  END
FROM dim_assets a
CROSS JOIN (SELECT generate_series(0, 2) AS idx) s;

-- Insert RORO data (last 30 days)
INSERT INTO fact_roro (roro_date, roro_index, vix_level, credit_spreads, em_flows, safe_haven_demand, regime)
SELECT 
  CURRENT_DATE - (d.idx || ' days')::interval,
  CASE 
    WHEN d.idx < 5 THEN 45 + (random() * 20)
    WHEN d.idx < 15 THEN 55 + (random() * 15)
    ELSE 35 + (random() * 25)
  END,
  CASE 
    WHEN d.idx < 5 THEN 18 + (random() * 5)
    WHEN d.idx < 15 THEN 15 + (random() * 4)
    ELSE 20 + (random() * 8)
  END,
  CASE 
    WHEN d.idx < 5 THEN 1.2 + (random() * 0.3)
    WHEN d.idx < 15 THEN 1.0 + (random() * 0.2)
    ELSE 1.4 + (random() * 0.4)
  END,
  CASE 
    WHEN d.idx < 5 THEN 2500 + (random() * 1500)
    WHEN d.idx < 15 THEN 3500 + (random() * 2000)
    ELSE 1500 + (random() * 1000)
  END,
  CASE 
    WHEN d.idx < 5 THEN 55 + (random() * 15)
    WHEN d.idx < 15 THEN 45 + (random() * 10)
    ELSE 65 + (random() * 20)
  END,
  CASE 
    WHEN d.idx < 5 THEN 'neutral'
    WHEN d.idx < 15 THEN 'risk_on'
    ELSE 'risk_off'
  END
FROM (SELECT generate_series(0, 29) AS idx) d;
