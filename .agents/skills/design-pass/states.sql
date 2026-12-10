-- Workspace states for the design pass, local database only. Each block is
-- one state; run the one you need, then reseed (pnpm db:seed:local, then
-- seed-design.sql) to get the populated workspace back:
--   sed -n '/^-- state: empty/,/^-- end/p' .agents/skills/design-pass/states.sql \
--     | sed '/^[[:space:]]*--/d' | pnpm everyapp db query --local --file -

-- state: empty (a workspace with nothing in it yet, deals off)
DELETE FROM record_list WHERE organization_id = 'dev-org';
DELETE FROM deal WHERE organization_id = 'dev-org';
DELETE FROM contact WHERE organization_id = 'dev-org';
DELETE FROM company WHERE organization_id = 'dev-org';
DELETE FROM activity WHERE organization_id = 'dev-org';
DELETE FROM email_thread WHERE organization_id = 'dev-org';
DELETE FROM calendar_event WHERE organization_id = 'dev-org';
UPDATE workspace SET deals_enabled = 0, name = coalesce(nullif(name, ''), 'Bramblewood'),
  onboarded_at = coalesce(onboarded_at, '2026-01-05T09:00:00.000Z')
  WHERE organization_id = 'dev-org';
-- end

-- state: onboarding (the owner hasn't named the workspace yet)
UPDATE workspace SET onboarded_at = NULL, name = '' WHERE organization_id = 'dev-org';
-- end

-- state: deals-off (the populated workspace with deals turned off)
UPDATE workspace SET deals_enabled = 0 WHERE organization_id = 'dev-org';
-- end

-- state: big-board (a five-stage company list with 100 cards, to check that the board scrolls and drags smoothly; adds to the seed)
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 100)
INSERT OR IGNORE INTO company (id, organization_id, name, domain, source, last_activity_at, created_at, updated_at)
SELECT
  'dz_big_' || i, 'dev-org',
  (CASE i % 6 WHEN 0 THEN 'Harbor' WHEN 1 THEN 'Juniper' WHEN 2 THEN 'Kestrel' WHEN 3 THEN 'Larkspur' WHEN 4 THEN 'Moorland' ELSE 'Nettle' END) || ' Wholesale ' || i,
  'wholesale' || i || '.example', 'MANUAL',
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || (i % 30) || ' days'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-40 days'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days')
FROM n;
INSERT OR IGNORE INTO record_list (id, organization_id, entity, name, color, description, follow_up_days, created_by_id, created_at, updated_at)
VALUES ('dz_list_big', 'dev-org', 'COMPANY', 'Wholesale pipeline', 'teal', 'Cafés and shops we sell beans to.', 21, 'dev-user', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-40 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-40 days'));
INSERT OR IGNORE INTO list_stage (id, organization_id, list_id, name, kind, position) VALUES
  ('dz_st_big_1', 'dev-org', 'dz_list_big', 'Prospect', 'OPEN', 0),
  ('dz_st_big_2', 'dev-org', 'dz_list_big', 'Sampled', 'OPEN', 1),
  ('dz_st_big_3', 'dev-org', 'dz_list_big', 'Trial order', 'OPEN', 2),
  ('dz_st_big_4', 'dev-org', 'dz_list_big', 'Regular', 'DONE', 3),
  ('dz_st_big_5', 'dev-org', 'dz_list_big', 'Lost', 'DROPPED', 4);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 100)
INSERT OR IGNORE INTO list_entry (id, organization_id, list_id, company_id, stage_id, stage_changed_at, added_by_id, added_at)
SELECT
  'dz_le_big_' || i, 'dev-org', 'dz_list_big', 'dz_big_' || i, 'dz_st_big_' || (1 + i % 5),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || (i % 40) || ' days'), 'dev-user',
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-40 days')
FROM n;
-- end

-- state: tracking-on (the tracking script live on two domains, with page views and a rate entered by hand; adds to the seed)
INSERT OR IGNORE INTO tracking_site (organization_id, site_id, created_at, updated_at)
VALUES ('dev-org', 'dz-site-0001', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'));
UPDATE tracking_site SET site_id = 'dz-site-0001' WHERE organization_id = 'dev-org' AND site_id IS NULL;
INSERT OR IGNORE INTO tracked_domain (id, organization_id, host, scope, page_views, last_seen_at, created_at)
VALUES
  ('dz_dom_1', 'dev-org', 'bramblewood.example', 'SITE_AND_SUBDOMAINS', 1284, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 hours'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')),
  ('dz_dom_2', 'dev-org', 'shop.bramblewood.example', 'EXACT_HOST', 312, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-12 days'));
-- end

-- state: saved-views (two contact views of the dev owner's, one shared; adds to the seed)
INSERT OR IGNORE INTO saved_view (id, organization_id, entity, name, shared, filters, owner_id, created_at, updated_at)
VALUES
  ('dz_view_1', 'dev-org', 'CONTACT', 'Roasters to call', 1, '{"q":"roasters"}', 'dev-user', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days')),
  ('dz_view_2', 'dev-org', 'CONTACT', 'Founders', 0, '{"q":"founder"}', 'dev-user', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days'));
-- end

-- state: pipeline (open deals across four stages and a few closed ones, for the Overview's sales panels; adds to the seed)
INSERT OR IGNORE INTO deal (id, organization_id, name, company_id, owner_id, stage, stage_changed_at, amount, currency, expected_close_date, base_amount, base_currency, fx_rate, fx_rate_at, closed_at, last_activity_at, created_at, updated_at)
VALUES
('dz_deal_1', 'dev-org', 'Kettle review series', 'demo_co_kettlenotes', 'dev-user', 'DEMO_BOOKED', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days'), 1800, 'USD', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+40 days'), 1800, 'USD', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days'), NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days')),
('dz_deal_2', 'dev-org', 'Wholesale beans for the café', 'demo_co_canister', 'dev-user', 'DEMO_BOOKED', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days'), 3200, 'USD', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+30 days'), 3200, 'USD', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days'), NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days')),
('dz_deal_3', 'dev-org', 'Grinder launch feature', 'demo_co_grinddaily', 'dev-user', 'DECISION_MAKER_BOUGHT_IN', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-20 days'), 4500, 'USD', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+12 days'), 4500, 'USD', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-20 days'), NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-20 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-20 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-20 days')),
('dz_deal_4', 'dev-org', 'Holiday gift guide placement', 'demo_co_slowpour', 'dev-user', 'CONTRACT_SENT', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days'), 2900, 'USD', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+6 days'), 2900, 'USD', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days'), NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')),
('dz_deal_5', 'dev-org', 'Spring catalogue ads', 'demo_co_tamped', 'dev-user', 'CLOSED_WON', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-70 days'), 3600, 'USD', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-40 days'), 3600, 'USD', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-70 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-40 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-70 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-70 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-70 days')),
('dz_deal_6', 'dev-org', 'Barista course sponsorship', 'demo_co_filterreview', 'dev-user', 'CLOSED_WON', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-45 days'), 5200, 'USD', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-10 days'), 5200, 'USD', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-45 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-10 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-45 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-45 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-45 days')),
('dz_deal_7', 'dev-org', 'Newsletter takeover', 'demo_co_hollowmere', 'dev-user', 'CLOSED_LOST', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-60 days'), 1500, 'USD', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-25 days'), 1500, 'USD', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-60 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-25 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-60 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-60 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-60 days')),
('dz_deal_8', 'dev-org', 'Brew guide reprint', 'demo_co_dailypour', 'dev-user', 'CLOSED_WON', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-100 days'), 2100, 'USD', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-75 days'), 2100, 'USD', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-100 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-75 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-100 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-100 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-100 days'));
-- end

-- state: long-list (a contact list with six open stages, so the Overview's stage bar runs past its four hues; adds to the seed)
INSERT OR IGNORE INTO record_list (id, organization_id, entity, name, color, description, follow_up_days, created_by_id, created_at, updated_at)
VALUES ('dz_list_long', 'dev-org', 'CONTACT', 'Café stockists', 'amber', 'Cafés we would like to stock the beans.', 14, 'dev-user', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-50 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-50 days'));
INSERT OR IGNORE INTO list_stage (id, organization_id, list_id, name, kind, position) VALUES
  ('dz_st_long_1', 'dev-org', 'dz_list_long', 'Found', 'OPEN', 0),
  ('dz_st_long_2', 'dev-org', 'dz_list_long', 'Emailed', 'OPEN', 1),
  ('dz_st_long_3', 'dev-org', 'dz_list_long', 'Samples sent', 'OPEN', 2),
  ('dz_st_long_4', 'dev-org', 'dz_list_long', 'Tasting booked', 'OPEN', 3),
  ('dz_st_long_5', 'dev-org', 'dz_list_long', 'Tasted', 'OPEN', 4),
  ('dz_st_long_6', 'dev-org', 'dz_list_long', 'Terms sent', 'OPEN', 5),
  ('dz_st_long_7', 'dev-org', 'dz_list_long', 'Stocking', 'DONE', 6),
  ('dz_st_long_8', 'dev-org', 'dz_list_long', 'Passed', 'DROPPED', 7);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 32)
INSERT OR IGNORE INTO list_entry (id, organization_id, list_id, contact_id, stage_id, stage_changed_at, added_by_id, added_at)
SELECT
  'dz_le_long_' || i, 'dev-org', 'dz_list_long', 'dz_ct_' || i, 'dz_st_long_' || (1 + i % 8),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || (i % 20) || ' days'), 'dev-user',
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-50 days')
FROM n;
-- end
