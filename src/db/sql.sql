-- PostgreSQL schema for a donation web platform
-- Ngôn ngữ chú thích: Tiếng Việt
-- Tương thích: PostgreSQL 14+

-- =========================
-- 0) Thiết lập & Extensions
-- =========================
SET TIME ZONE 'UTC';

-- Dùng gen_random_uuid() cho UUID
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- cung cấp gen_random_uuid()

-- Email, username không phân biệt hoa thường
CREATE EXTENSION IF NOT EXISTS citext;

-- Tìm kiếm mờ (ví dụ tìm theo tên campaign)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- =========================
-- 1) Kiểu dữ liệu & Domain
-- =========================
-- Mã tiền tệ theo ISO-4217
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'currency_code') THEN
    CREATE DOMAIN currency_code AS CHAR(3)
      CHECK (VALUE ~ '^[A-Z]{3}$');
  END IF;
END $$;

-- Các ENUM để tránh "magic string"
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_status') THEN
    CREATE TYPE user_status AS ENUM ('active','disabled','pending');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'org_verification') THEN
    CREATE TYPE org_verification AS ENUM ('unverified','reviewing','verified','rejected');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'member_role') THEN
    CREATE TYPE member_role AS ENUM ('owner','admin','finance','editor','viewer');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'campaign_status') THEN
    CREATE TYPE campaign_status AS ENUM ('draft','active','paused','completed','archived');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'donation_status') THEN
    CREATE TYPE donation_status AS ENUM ('pending','succeeded','refunded','failed','disputed','canceled');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_provider') THEN
    CREATE TYPE payment_provider AS ENUM ('paypal','momo','zalo','vnpay','bank_transfer');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method_type') THEN
    CREATE TYPE payment_method_type AS ENUM ('card','bank_account','ewallet','other');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'txn_type') THEN
    CREATE TYPE txn_type AS ENUM ('authorization','capture','charge','refund','chargeback','payout','fee');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'txn_status') THEN
    CREATE TYPE txn_status AS ENUM ('pending','succeeded','failed','canceled');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'interval_unit') THEN
    CREATE TYPE interval_unit AS ENUM ('day','week','month','quarter','year');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN
    CREATE TYPE subscription_status AS ENUM ('active','paused','canceled','past_due','incomplete');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payout_status') THEN
    CREATE TYPE payout_status AS ENUM ('scheduled','processing','paid','failed','canceled');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'purpose_consent') THEN
    CREATE TYPE purpose_consent AS ENUM ('marketing','product_updates','campaign_updates','sms');
  END IF;
END $$;

-- =========================
-- 2) Hàm tiện ích & Trigger
-- =========================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- =========================
-- 3) Bảng danh mục dùng chung
-- =========================
CREATE TABLE IF NOT EXISTS countries (
  code CHAR(2) PRIMARY KEY,             -- ISO-3166-1 alpha-2
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS currencies (
  code currency_code PRIMARY KEY,        -- ISO-4217
  name TEXT NOT NULL,
  symbol TEXT,
  decimals SMALLINT NOT NULL DEFAULT 2
);

-- Tỷ giá để quy đổi báo cáo
CREATE TABLE IF NOT EXISTS fx_rates (
  base currency_code NOT NULL,
  quote currency_code NOT NULL,
  rate NUMERIC(20,10) NOT NULL CHECK (rate > 0),
  as_of TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (base, quote, as_of)
);

-- =========================
-- 4) Người dùng & phân quyền
-- =========================
CREATE TABLE IF NOT EXISTS app_user (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email CITEXT UNIQUE NOT NULL,
  password_hash TEXT,                    -- Nếu dùng OAuth thì có thể NULL
  full_name TEXT,
  avatar_url TEXT,
  locale TEXT DEFAULT 'vi',
  time_zone TEXT DEFAULT 'Asia/Ho_Chi_Minh',
  status user_status NOT NULL DEFAULT 'active',
  is_email_verified BOOLEAN NOT NULL DEFAULT false,
  phone TEXT,
  created_aNULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE TRIGGER app_user_set_updated_at
BEFORE UPDATE ON app_user
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =========================
-- 5) Tổ chức nhận gây quỹ (charity/ngo)
-- =========================
CREATE TABLE IF NOT EXISTS organization (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  website TEXT,
  logo_url TEXT,
  country_code CHAR(2) REFERENCES countries(code),
  currency currency_code NOT NULL DEFAULT 'USD',   -- tiền tệ hạch toán chính
  tax_id TEXT,                                    -- EIN/MST
  verification org_verification NOT NULL DEFAULT 'unverified',
  created_by UUID REFERENCES app_user(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (slug)
);
CREATE TRIGGER organization_set_updated_at
BEFORE UPDATE ON organization
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Thành viên tổ chức & vai trò
CREATE TABLE IF NOT EXISTS org_member (
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  role member_role NOT NULL DEFAULT 'viewer',
  invited_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (org_id, user_id)
);

-- Tài khoản nhận tiền (bank/ewallet) của tổ chức để payout
CREATE TABLE IF NOT EXISTS org_bank_account (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  provider payment_provider NOT NULL,
  country CHAR(2) REFERENCES countries(code),
  currency currency_code NOT NULL,
  bank_name TEXT,
  account_holder_name TEXT,
  account_number_last4 TEXT,
  iban_last4 TEXT,
  routing_number TEXT,
  provider_account_id TEXT,       -- id ở cổng thanh toán
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER org_bank_account_set_updated_at
BEFORE UPDATE ON org_bank_account
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =========================
-- 6) Chiến dịch gây quỹ (Campaign)
-- =========================
CREATE TABLE IF NOT EXISTS campaign (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  goal_amount NUMERIC(20,2) CHECK (goal_amount >= 0),
  currency currency_code NOT NULL,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  status campaign_status NOT NULL DEFAULT 'draft',
  cover_image_url TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_campaign_org_status ON campaign(org_id, status);
CREATE INDEX IF NOT EXISTS idx_campaign_start_end ON campaign(start_at, end_at);
CREATE TRIGGER campaign_set_updated_at
BEFORE UPDATE ON campaign
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Các mốc ủng hộ (tier/perk)
CREATE TABLE IF NOT EXISTS campaign_tier (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campaign(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  amount NUMERIC(20,2) NOT NULL CHECK (amount > 0),
  currency currency_code NOT NULL,
  quantity_limit INT,                    -- số lượng tối đa
  sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_campaign_tier_campaign ON campaign_tier(campaign_id);

-- =========================
-- 7) Phương thức & dữ liệu thanh toán phía người ủng hộ
-- =========================
-- Địa chỉ thanh toán (billing)
CREATE TABLE IF NOT EXISTS address (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line1 TEXT,
  line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country_code CHAR(2) REFERENCES countries(code)
);

-- Phương thức thanh toán được lưu của người dùng (tokenized)
CREATE TABLE IF NOT EXISTS payment_method (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  provider payment_provider NOT NULL,
  type payment_method_type NOT NULL,
  provider_pm_id TEXT,                 -- id PM ở cổng
  brand TEXT,
  last4 TEXT,
  exp_month SMALLINT,
  exp_year SMALLINT,
  country CHAR(2),
  billing_address_id UUID REFERENCES address(id) ON DELETE SET NULL,
  fingerprint TEXT,                    -- chống trùng thẻ
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_pm_id)
);
CREATE INDEX IF NOT EXISTS idx_payment_method_user ON payment_method(user_id);
CREATE TRIGGER payment_method_set_updated_at
BEFORE UPDATE ON payment_method
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =========================
-- 8) Subscription (tái diễn định kỳ)
-- =========================
CREATE TABLE IF NOT EXISTS subscription (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaign(id) ON DELETE SET NULL,
  payment_method_id UUID REFERENCES payment_method(id) ON DELETE SET NULL,
  amount NUMERIC(20,2) NOT NULL CHECK (amount > 0),
  currency currency_code NOT NULL,
  interval interval_unit NOT NULL,
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  status subscription_status NOT NULL DEFAULT 'incomplete',
  start_at TIMESTAMPTZ DEFAULT now(),
  next_billing_at TIMESTAMPTZ,
  last_billed_at TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ,
  provider_subscription_id TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subscription_billing ON subscription(status, next_billing_at);
CREATE INDEX IF NOT EXISTS idx_subscription_user ON subscription(user_id);
CREATE TRIGGER subscription_set_updated_at
BEFORE UPDATE ON subscription
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =========================
-- 9) Donation & giao dịch
-- =========================
-- Donation: có thể nặc danh -> donor_user_id NULL
-- Lưu cả phí và quy đổi nếu cần
CREATE TABLE IF NOT EXISTS donation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaign(id) ON DELETE SET NULL,
  donor_user_id UUID REFERENCES app_user(id) ON DELETE SET NULL,
  subscription_id UUID REFERENCES subscription(id) ON DELETE SET NULL,
  tier_id UUID REFERENCES campaign_tier(id) ON DELETE SET NULL,
  amount NUMERIC(20,2) NOT NULL CHECK (amount > 0),      -- số tiền nhà tài trợ trả
  currency currency_code NOT NULL,
  platform_fee_amount NUMERIC(20,2) NOT NULL DEFAULT 0 CHECK (platform_fee_amount >= 0),
  payment_fee_amount NUMERIC(20,2) NOT NULL DEFAULT 0 CHECK (payment_fee_amount >= 0),
  net_amount NUMERIC(20,2) GENERATED ALWAYS AS (amount - platform_fee_amount - payment_fee_amount) STORED,
  org_currency currency_code NOT NULL,                    -- tiền tệ hạch toán của org
  fx_rate NUMERIC(20,10),                                 -- tỷ giá amount -> org_currency tại thời điểm thu
  message TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,                -- donor muốn hiển thị tên
  tribute_name TEXT,                                      -- "Ủng hộ thay mặt ..."
  tribute_email CITEXT,
  status donation_status NOT NULL DEFAULT 'pending',
  provider payment_provider NOT NULL,
  provider_charge_id TEXT,                                -- id giao dịch ở cổng
  receipt_id UUID,                                        -- tham chiếu sau khi phát hành
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_charge_id)
);
CREATE INDEX IF NOT EXISTS idx_donation_lookup ON donation(org_id, campaign_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_donation_donor ON donation(donor_user_id) WHERE donor_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_donation_public ON donation(is_public) WHERE is_public = true;
CREATE TRIGGER donation_set_updated_at
BEFORE UPDATE ON donation
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Bảng transaction chi tiết (có thể nhiều record cho 1 donation: auth, capture, refund...)
CREATE TABLE IF NOT EXISTS payment_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID REFERENCES donation(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  type txn_type NOT NULL,
  status txn_status NOT NULL DEFAULT 'pending',
  amount NUMERIC(20,2) NOT NULL CHECK (amount >= 0),
  currency currency_code NOT NULL,
  provider payment_provider NOT NULL,
  provider_txn_id TEXT,
  processed_at TIMESTAMPTZ,
  raw JSONB DEFAULT '{}'::jsonb,             -- payload gốc từ cổng thanh toán
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_txn_org_type ON payment_transaction(org_id, type);
CREATE INDEX IF NOT EXISTS idx_txn_provider ON payment_transaction(provider, provider_txn_id);

-- Hoàn tiền/chargeback mapping nhanh
CREATE TABLE IF NOT EXISTS refund (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID NOT NULL REFERENCES donation(id) ON DELETE CASCADE,
  txn_id UUID REFERENCES payment_transaction(id) ON DELETE SET NULL,
  amount NUMERIC(20,2) NOT NULL CHECK (amount > 0),
  currency currency_code NOT NULL,
  reason TEXT,
  status txn_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

-- =========================
-- 10) Biên nhận/hoá đơn & số chứng từ
-- =========================
CREATE TABLE IF NOT EXISTS receipt (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  donation_id UUID UNIQUE REFERENCES donation(id) ON DELETE SET NULL,
  number TEXT NOT NULL,                               -- số chứng từ (duy nhất theo org)
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  tax_deductible BOOLEAN NOT NULL DEFAULT true,
  pdf_url TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  UNIQUE (org_id, number)
);

-- Liên kết ngược từ donation -> receipt (optional, tránh vòng FK cứng)
ALTER TABLE donation
  ADD CONSTRAINT donation_receipt_fk
  FOREIGN KEY (receipt_id) REFERENCES receipt(id) ON DELETE SET NULL;

-- =========================
-- 11) Payout tới tổ chức
-- =========================
CREATE TABLE IF NOT EXISTS payout (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  destination_account_id UUID REFERENCES org_bank_account(id) ON DELETE SET NULL,
  amount NUMERIC(20,2) NOT NULL CHECK (amount > 0),
  currency currency_code NOT NULL,
  status payout_status NOT NULL DEFAULT 'scheduled',
  scheduled_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  provider payment_provider,
  provider_payout_id TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payout_org_status ON payout(org_id, status);
CREATE TRIGGER payout_set_updated_at
BEFORE UPDATE ON payout
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =========================
-- 12) Matching fund (nhà tài trợ đối ứng)
-- =========================
CREATE TABLE IF NOT EXISTS match_fund (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaign(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  cap_amount NUMERIC(20,2) CHECK (cap_amount >= 0),
  match_ratio NUMERIC(10,4) NOT NULL DEFAULT 1.0 CHECK (match_ratio >= 0),  -- 1.0 nghĩa là 1:1
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mapping donation -> matched amount
CREATE TABLE IF NOT EXISTS match_allocation (
  match_fund_id UUID NOT NULL REFERENCES match_fund(id) ON DELETE CASCADE,
  donation_id UUID NOT NULL REFERENCES donation(id) ON DELETE CASCADE,
  matched_amount NUMERIC(20,2) NOT NULL CHECK (matched_amount >= 0),
  PRIMARY KEY (match_fund_id, donation_id)
);

-- =========================
-- 13) Webhook & nhật ký hệ thống
-- =========================
CREATE TABLE IF NOT EXISTS webhook_event (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source payment_provider NOT NULL,    -- stripe/paypal/...
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  attempt_count INT NOT NULL DEFAULT 0,
  last_error TEXT
);
CREATE INDEX IF NOT EXISTS idx_webhook_source_type ON webhook_event(source, event_type);

CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organization(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES app_user(id) ON DELETE SET NULL,
  action TEXT NOT NULL,                  -- ví dụ: 'campaign.update'
  target_table TEXT,
  target_id UUID,
  diff JSONB,                            -- thay đổi trước/sau
  ip INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_org_time ON audit_log(org_id, created_at DESC);

-- =========================
-- 14) Consent & thông báo
-- =========================
CREATE TABLE IF NOT EXISTS user_consent (
  user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  purpose purpose_consent NOT NULL,
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, purpose)
);

CREATE TABLE IF NOT EXISTS notification_pref (
  user_id UUID PRIMARY KEY REFERENCES app_user(id) ON DELETE CASCADE,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  push_enabled BOOLEAN NOT NULL DEFAULT true,
  sms_enabled  BOOLEAN NOT NULL DEFAULT false,
  categories JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER notification_pref_set_updated_at
BEFORE UPDATE ON notification_pref
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =========================
-- 15) Một số VIEW báo cáo
-- =========================
-- Tổng quan số tiền quy đổi về tiền tệ hạch toán của tổ chức
CREATE OR REPLACE VIEW v_org_revenue AS
SELECT
  d.org_id,
  date_trunc('day', d.created_at) AS day,
  SUM(CASE WHEN d.status = 'succeeded' THEN COALESCE(d.fx_rate,1) * d.amount ELSE 0 END) AS gross_converted,
  SUM(CASE WHEN d.status = 'succeeded' THEN COALESCE(d.fx_rate,1) * d.platform_fee_amount ELSE 0 END) AS platform_fee_converted,
  SUM(CASE WHEN d.status = 'succeeded' THEN COALESCE(d.fx_rate,1) * d.payment_fee_amount ELSE 0 END) AS payment_fee_converted,
  SUM(CASE WHEN d.status = 'succeeded' THEN COALESCE(d.fx_rate,1) * d.net_amount ELSE 0 END) AS net_converted
FROM donation d
GROUP BY 1,2;

-- LTV theo người ủng hộ (đã đăng ký)
CREATE OR REPLACE VIEW v_donor_ltv AS
SELECT
  donor_user_id AS user_id,
  COUNT(*) FILTER (WHERE status = 'succeeded') AS donations_count,
  SUM(amount) FILTER (WHERE status = 'succeeded') AS total_amount,
  MIN(created_at) FILTER (WHERE status = 'succeeded') AS first_donation_at,
  MAX(created_at) FILTER (WHERE status = 'succeeded') AS last_donation_at
FROM donation
GROUP BY donor_user_id;

-- =========================
-- 16) Index nâng cao & tối ưu hoá
-- =========================
-- Partial index để truy vấn nhanh các donation thành công
CREATE INDEX IF NOT EXISTS idx_donation_succeeded ON donation(org_id, campaign_id, created_at)
WHERE status = 'succeeded';

-- Tìm kiếm tiêu đề/slug campaign bằng trigram
CREATE INDEX IF NOT EXISTS idx_campaign_title_trgm ON campaign USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_campaign_slug_trgm  ON campaign USING GIN (slug gin_trgm_ops);

-- =========================
-- 17) Gợi ý Partition (tuỳ chọn cho dữ liệu lớn)
-- =========================
-- Ví dụ partition bảng donation theo tháng bằng created_at.
-- LƯU Ý: Cần tạo các partition con theo lịch. Dưới đây là ví dụ khởi tạo một phân vùng mặc định.
-- Bạn có thể triển khai sau khi dữ liệu lớn (>10 triệu bản ghi).
--
-- ALTER TABLE donation PARTITION BY RANGE (created_at);
-- CREATE TABLE donation_default PARTITION OF donation DEFAULT;
-- (Sau đó tạo các PARTITION theo tháng: donation_2025_08 FOR VALUES FROM ('2025-08-01') TO ('2025-09-01'); ...)

-- =========================
-- 18) Ràng buộc & chất lượng dữ liệu bổ sung
-- =========================
-- Không cho phép campaign kết thúc trước khi bắt đầu
ALTER TABLE campaign
  ADD CONSTRAINT campaign_time_check CHECK (end_at IS NULL OR start_at IS NULL OR end_at >= start_at);

-- Receipt number mẫu do ứng dụng sinh (ví dụ ORG-YYYY-000001). Đảm bảo duy nhất theo org qua UNIQUE đã tạo.

-- =========================
-- 19) Row-Level Security (tuỳ chọn, bật khi dùng Supabase/PostgREST...)
-- =========================
-- ALTER TABLE organization ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE campaign ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE donation ENABLE ROW LEVEL SECURITY;
-- ...
-- Sau đó tạo POLICY phù hợp với mô hình quyền (owner/admin/editor/viewer).

-- =========================
-- 20) Seed dữ liệu nhẹ (tham khảo)
-- =========================
INSERT INTO countries(code, name) VALUES
  ('VN','Vietnam') ON CONFLICT DO NOTHING;

INSERT INTO currencies(code, name, symbol, decimals) VALUES
  ('VND','Vietnamese Dong','₫',0),
  ('USD','US Dollar','$',2)
ON CONFLICT DO NOTHING;

-- HẾT: Schema cốt lõi cho dự án web donate.
