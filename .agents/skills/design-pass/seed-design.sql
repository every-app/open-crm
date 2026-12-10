-- Design states on top of the Bramblewood demo, for the design pass only:
--   pnpm db:seed:local
--   sed '/^[[:space:]]*--/d' .agents/skills/design-pass/seed-design.sql | pnpm everyapp db query --local --file -
-- Everything here is made up (domains end in .example). It adds what the
-- demo lacks for screenshots: long names, a few hundred rows, captured email
-- and meetings, website visits and a form submission, and a custom field.
-- Running it again resets these rows (ids starting `dz_`) and leaves the rest.

DELETE FROM contact WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM company WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM email_thread WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM calendar_event WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM activity WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM tracked_event WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM tracked_visitor WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM form_submission WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM field_definition WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';
DELETE FROM record_list WHERE organization_id = 'dev-org' AND id LIKE 'dz_%';

-- A company with a very long name and domain, and one with nothing filled in.
INSERT INTO company (id, organization_id, name, domain, website, industry, description, owner_id, source, last_activity_at, created_at, updated_at) VALUES
  ('dz_co_long', 'dev-org', 'The Northern Hemisphere Specialty Coffee Roasters and Brewing Equipment Cooperative', 'northern-hemisphere-specialty-coffee-cooperative.example', 'https://northern-hemisphere-specialty-coffee-cooperative.example', 'Food & beverage', 'A cooperative of forty-two roasters across Scandinavia, the Baltics and Scotland, buying green coffee together and sharing a brewing lab.', 'dev-user', 'EMAIL', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days')),
  ('dz_co_bare', 'dev-org', 'Quietcup', NULL, NULL, NULL, NULL, NULL, 'MANUAL', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'));

-- Forty more companies, so tables page and scroll.
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 40)
INSERT INTO company (id, organization_id, name, domain, website, industry, owner_id, source, last_activity_at, created_at, updated_at)
SELECT
  'dz_co_' || i, 'dev-org',
  (CASE i % 8 WHEN 0 THEN 'Ember' WHEN 1 THEN 'Copperleaf' WHEN 2 THEN 'Fieldstone' WHEN 3 THEN 'Lowtide' WHEN 4 THEN 'Marigold' WHEN 5 THEN 'Ironbark' WHEN 6 THEN 'Saltmarsh' ELSE 'Thistle' END)
    || ' ' || (CASE i % 5 WHEN 0 THEN 'Roasters' WHEN 1 THEN 'Coffee Co.' WHEN 2 THEN 'Café' WHEN 3 THEN 'Brew Bar' ELSE 'Supply' END) || ' ' || i,
  'company' || i || '.example', 'https://company' || i || '.example',
  CASE i % 4 WHEN 0 THEN 'Retail' WHEN 1 THEN 'Food & beverage' WHEN 2 THEN 'Media' ELSE NULL END,
  CASE WHEN i % 3 = 0 THEN 'dev-user' ELSE NULL END,
  CASE i % 3 WHEN 0 THEN 'IMPORT' WHEN 1 THEN 'EMAIL' ELSE 'MANUAL' END,
  CASE WHEN i % 4 = 0 THEN NULL ELSE strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || (i * 2) || ' days') END,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || (i * 3) || ' days'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || i || ' days')
FROM n;

-- A contact with a long name, title and address; one with only an email.
INSERT INTO contact (id, organization_id, first_name, last_name, email, title, phone, company_id, owner_id, source, last_activity_at, created_at, updated_at) VALUES
  ('dz_ct_long', 'dev-org', 'Annika-Josefine', 'Vandenberghe-Lindqvist', 'annika-josefine.vandenberghe-lindqvist@northern-hemisphere-specialty-coffee-cooperative.example', 'Head of Green Coffee Sourcing and Supplier Partnerships', '+46 70 123 45 67', 'dz_co_long', 'dev-user', 'EMAIL', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days')),
  ('dz_ct_bare', 'dev-org', 'hello', NULL, 'hello@quietcup.example', NULL, NULL, 'dz_co_bare', NULL, 'TRACKING', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'));

-- Sixty more contacts at those companies.
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 60)
INSERT INTO contact (id, organization_id, first_name, last_name, email, title, company_id, owner_id, source, last_activity_at, created_at, updated_at)
SELECT
  'dz_ct_' || i, 'dev-org',
  CASE i % 10 WHEN 0 THEN 'Ada' WHEN 1 THEN 'Bruno' WHEN 2 THEN 'Chiara' WHEN 3 THEN 'Dev' WHEN 4 THEN 'Elif' WHEN 5 THEN 'Femi' WHEN 6 THEN 'Greta' WHEN 7 THEN 'Hiro' WHEN 8 THEN 'Ines' ELSE 'Jamal' END,
  CASE i % 7 WHEN 0 THEN 'Okafor' WHEN 1 THEN 'Lindgren' WHEN 2 THEN 'Moreau' WHEN 3 THEN 'Tanaka' WHEN 4 THEN 'Silva' WHEN 5 THEN 'Novak' ELSE 'Park' END,
  'person' || i || '@company' || (((i - 1) % 40) + 1) || '.example',
  CASE i % 5 WHEN 0 THEN 'Founder' WHEN 1 THEN 'Head of marketing' WHEN 2 THEN 'Buyer' WHEN 3 THEN NULL ELSE 'Editor' END,
  'dz_co_' || (((i - 1) % 40) + 1),
  CASE WHEN i % 2 = 0 THEN 'dev-user' ELSE NULL END,
  CASE i % 4 WHEN 0 THEN 'IMPORT' WHEN 1 THEN 'EMAIL' WHEN 2 THEN 'CALENDAR' ELSE 'MANUAL' END,
  CASE WHEN i % 5 = 0 THEN NULL ELSE strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || i || ' days') END,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || (i * 2) || ' days'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || i || ' days')
FROM n;

-- Maya's captured email: one thread, two messages, and the timeline line.
INSERT INTO email_thread (id, organization_id, root_message_id, subject, company_id, contact_id, first_message_at, last_message_at, message_count) VALUES
  ('dz_th_maya', 'dev-org', '<dz-maya-1@dailypour.example>', 'Spring gear issue: kettle photos', 'demo_co_dailypour', 'demo_ct_maya', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 2),
  ('dz_th_long', 'dev-org', '<dz-long-1@coop.example>', 'Re: Re: Fwd: Green coffee allocation for the 2027 harvest across all forty-two member roasteries', 'dz_co_long', 'dz_ct_long', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1);
INSERT INTO email_message (id, organization_id, thread_id, rfc_message_id, synced_by_user_id, direction, from_email, from_name, recipients, subject, snippet, body, sent_at) VALUES
  ('dz_msg_maya_1', 'dev-org', 'dz_th_maya', '<dz-maya-1@dailypour.example>', 'dev-user', 'INBOUND', 'maya@dailypour.example', 'Maya Chen', json('{"to":[{"email":"dev@everyapp.localhost","name":"dev"}],"cc":[]}'), 'Spring gear issue: kettle photos', 'Could you send three high-res photos of the kettle by Friday?', 'Hi! Could you send three high-res photos of the kettle by Friday? We go to print on the 20th. Thanks, Maya', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 days')),
  ('dz_msg_maya_2', 'dev-org', 'dz_th_maya', '<dz-maya-2@bramblewood.example>', 'dev-user', 'OUTBOUND', 'dev@everyapp.localhost', 'dev', json('{"to":[{"email":"maya@dailypour.example","name":"Maya Chen"}],"cc":[]}'), 'Re: Spring gear issue: kettle photos', 'Here they are, plus one of the gooseneck in use.', 'Here they are, plus one of the gooseneck in use. Let me know if you need anything else.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days')),
  ('dz_msg_long_1', 'dev-org', 'dz_th_long', '<dz-long-1@coop.example>', 'dev-user', 'INBOUND', 'annika-josefine.vandenberghe-lindqvist@northern-hemisphere-specialty-coffee-cooperative.example', 'Annika-Josefine Vandenberghe-Lindqvist', json('{"to":[{"email":"dev@everyapp.localhost","name":"dev"}],"cc":[]}'), 'Re: Re: Fwd: Green coffee allocation for the 2027 harvest across all forty-two member roasteries', 'Attaching the allocation sheet. The board meets on the 14th to approve it.', 'Attaching the allocation sheet. The board meets on the 14th to approve it.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'));
INSERT INTO activity (id, organization_id, type, subject, body, occurred_at, company_id, contact_id, created_by_id, email_thread_id, meta) VALUES
  ('dz_act_maya_mail', 'dev-org', 'EMAIL', 'Spring gear issue: kettle photos', 'Here they are, plus one of the gooseneck in use.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 'demo_co_dailypour', 'demo_ct_maya', 'dev-user', 'dz_th_maya', json('{"synced":true,"source":"gmail"}')),
  ('dz_act_long_mail', 'dev-org', 'EMAIL', 'Re: Re: Fwd: Green coffee allocation for the 2027 harvest across all forty-two member roasteries', 'Attaching the allocation sheet. The board meets on the 14th to approve it.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 'dz_co_long', 'dz_ct_long', 'dev-user', 'dz_th_long', json('{"synced":true,"source":"gmail"}'));

-- A captured meeting with Maya, next week.
INSERT INTO calendar_event (id, organization_id, ical_uid, original_start_time, title, description, location, conference_url, starts_at, ends_at, status, organizer_email, company_id, contact_id, synced_by_user_id) VALUES
  ('dz_ev_maya', 'dev-org', 'dz-maya-call@bramblewood.example', strftime('%Y-%m-%dT10:00:00.000Z', 'now', '+5 days'), 'Guide outline with The Daily Pour', 'Walk through the guide outline and photo list.', NULL, 'https://meet.example/abc-defg-hij', strftime('%Y-%m-%dT10:00:00.000Z', 'now', '+5 days'), strftime('%Y-%m-%dT10:30:00.000Z', 'now', '+5 days'), 'confirmed', 'dev@everyapp.localhost', 'demo_co_dailypour', 'demo_ct_maya', 'dev-user');
INSERT INTO calendar_attendee (id, organization_id, event_id, email, name, response_status, is_organizer, contact_id) VALUES
  ('dz_att_maya_1', 'dev-org', 'dz_ev_maya', 'dev@everyapp.localhost', 'dev', 'accepted', 1, NULL),
  ('dz_att_maya_2', 'dev-org', 'dz_ev_maya', 'maya@dailypour.example', 'Maya Chen', 'accepted', 0, 'demo_ct_maya');
INSERT INTO activity (id, organization_id, type, subject, body, occurred_at, company_id, contact_id, created_by_id, calendar_event_id, meta) VALUES
  ('dz_act_maya_meet', 'dev-org', 'MEETING', 'Guide outline with The Daily Pour', NULL, strftime('%Y-%m-%dT10:00:00.000Z', 'now', '+5 days'), 'demo_co_dailypour', 'demo_ct_maya', 'dev-user', 'dz_ev_maya', json('{"synced":true,"source":"calendar"}'));

-- Website visits: the bare contact came from a form on the website.
INSERT INTO tracked_visitor (organization_id, id, contact_id, first_source, first_medium, first_campaign, first_referrer, first_landing, first_touch_at, last_source, last_medium, last_landing, last_touch_at, first_seen, last_seen) VALUES
  ('dev-org', 'dz_vis_quiet', 'dz_ct_bare', 'google', 'organic', NULL, 'https://www.google.example/', '/guides/pour-over', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-6 days'), 'newsletter', 'email', '/kettle', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-6 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'));
INSERT INTO tracked_event (id, organization_id, visitor_id, type, host, path, referrer, label, source, medium, occurred_at) VALUES
  ('dz_ev_1', 'dev-org', 'dz_vis_quiet', 'pageview', 'bramblewood.example', '/guides/pour-over', 'https://www.google.example/', NULL, 'google', 'organic', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-6 days')),
  ('dz_ev_2', 'dev-org', 'dz_vis_quiet', 'pageview', 'bramblewood.example', '/kettle', NULL, NULL, NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-6 days', '+2 minutes')),
  ('dz_ev_3', 'dev-org', 'dz_vis_quiet', 'pageview', 'bramblewood.example', '/kettle', NULL, NULL, 'newsletter', 'email', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days')),
  ('dz_ev_4', 'dev-org', 'dz_vis_quiet', 'pageview', 'bramblewood.example', '/wholesale', NULL, NULL, NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days', '+3 minutes'));
INSERT INTO form_submission (id, organization_id, visitor_id, contact_id, host, path, email, fields, dedupe_key, filed_at, created_at) VALUES
  ('dz_form_quiet', 'dev-org', 'dz_vis_quiet', 'dz_ct_bare', 'bramblewood.example', '/wholesale', 'hello@quietcup.example', json('{"email":"hello@quietcup.example","message":"Do you sell the kettle wholesale?"}'), 'dz-form-quiet', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days', '+4 minutes'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days', '+4 minutes'));
