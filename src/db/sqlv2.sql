-- ================================
-- CẤU TRÚC DATABASE CHO WEBSITE DONATE
-- ================================

-- 1. Bảng người dùng (Users)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    phone VARCHAR(20),
    avatar_url VARCHAR(500),
    bio TEXT,
    date_of_birth DATE,
    gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'other')),
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'streamer', 'admin', 'moderator')),
    balance DECIMAL(15,2) DEFAULT 0.00,
    total_donated DECIMAL(15,2) DEFAULT 0.00,
    total_received DECIMAL(15,2) DEFAULT 0.00,
    social_links JSONB, -- {facebook, youtube, tiktok, etc.}
    settings JSONB, -- Cài đặt cá nhân
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng donation_profiles (Hồ sơ nhận donate)
CREATE TABLE donation_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    donation_url: VARCHAR(200) UNIQUE NOT NULL,
    cover_image_url VARCHAR(500),
    donation_enabled BOOLEAN DEFAULT TRUE,
    minimum_donation DECIMAL(10,2) DEFAULT 8000.00,
    maximum_donation DECIMAL(15,2) DEFAULT 10000000.00,
    donation_message_settings JSONB, -- {allow_message, require_message, max_length}
    donation_sound_enabled BOOLEAN DEFAULT TRUE,
    donation_sound_url VARCHAR(500),
    auto_thank_message TEXT,
    
    -- Thông tin streaming/content
    content_type VARCHAR(50), -- gaming, music, art, education, lifestyle, etc.
    streaming_platforms JSONB, -- {youtube, facebook, tiktok, twitch}
    is_currently_live BOOLEAN DEFAULT FALSE,
    current_live_url VARCHAR(500),
    live_viewer_count INTEGER DEFAULT 0,
    
    -- Thống kê
    total_donations_received DECIMAL(15,2) DEFAULT 0.00,
    total_donors INTEGER DEFAULT 0,
    follower_count INTEGER DEFAULT 0,
    average_donation DECIMAL(10,2) DEFAULT 0.00,
    rating DECIMAL(3,2) DEFAULT 5.00,
    rating_count INTEGER DEFAULT 0,
    
    -- Trạng thái và cài đặt
    profile_visibility VARCHAR(20) DEFAULT 'public' CHECK (profile_visibility IN ('public', 'private', 'followers_only')),
    allow_anonymous_donations BOOLEAN DEFAULT TRUE,
    featured BOOLEAN DEFAULT FALSE, -- Được đề xuất trên trang chủ
    verified BOOLEAN DEFAULT FALSE, -- Đã xác thực
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended', 'pending_review')),
    
    -- Metadata
    tags VARCHAR(255)[], -- Array các tag như ["gaming", "vietnamese", "funny"]
    social_links JSONB, -- {facebook, instagram, youtube, tiktok, twitter}
    contact_info JSONB, -- {email, phone} cho business
    timezone VARCHAR(50) DEFAULT 'Asia/Ho_Chi_Minh',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(user_id) -- Mỗi user chỉ có 1 donation profile
);

-- 3. Bảng donations (Giao dịch donate)
CREATE TABLE donations (
    id SERIAL PRIMARY KEY,
    donor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    recipient_id INTEGER REFERENCES users(id) ON DELETE CASCADE, -- Người nhận donate
    amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
    currency VARCHAR(5) DEFAULT 'VND',
    message TEXT,
    is_anonymous BOOLEAN DEFAULT FALSE,
    donor_display_name VARCHAR(100), -- Tên hiển thị (có thể khác username)
    payment_method VARCHAR(30) NOT NULL, -- bank, momo, zalopay, etc.
    transaction_id VARCHAR(100),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    processing_fee DECIMAL(10,2) DEFAULT 0.00,
    platform_fee DECIMAL(10,2) DEFAULT 0.00, -- Phí nền tảng
    net_amount DECIMAL(15,2), -- Số tiền sau phí
    
    -- Metadata
    ip_address INET,
    user_agent TEXT,
    donation_context VARCHAR(50), -- 'live_stream', 'profile_visit', 'goal_support', etc.
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    refunded_at TIMESTAMP,
    
    -- Constraints
    CONSTRAINT valid_donor CHECK (donor_id != recipient_id) -- Không thể donate cho chính mình
);

-- 4. Bảng payment_methods (Phương thức thanh toán)
CREATE TABLE payment_methods (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    description TEXT,
    icon_url VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    fee_percentage DECIMAL(5,4) DEFAULT 0.00,
    fixed_fee DECIMAL(10,2) DEFAULT 0.00,
    min_amount DECIMAL(10,2) DEFAULT 1000.00,
    max_amount DECIMAL(15,2),
    config JSONB, -- Cấu hình API
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Bảng follows (Theo dõi người dùng)
CREATE TABLE follows (
    id SERIAL PRIMARY KEY,
    follower_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    following_id INTEGER REFERENCES users(id) ON DELETE CASCADE, -- Người được theo dõi
    notification_enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(follower_id, following_id),
    CONSTRAINT no_self_follow CHECK (follower_id != following_id)
);

-- 6. Bảng comments (Bình luận trên profile)
CREATE TABLE comments (
    id SERIAL PRIMARY KEY,
    commenter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    profile_owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE, -- Chủ profile
    donation_id INTEGER REFERENCES donations(id) ON DELETE SET NULL,
    parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_pinned BOOLEAN DEFAULT FALSE,
    like_count INTEGER DEFAULT 0,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Bảng notifications (Thông báo)
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL, -- donation_received, new_follower, etc.
    title VARCHAR(200) NOT NULL,
    content TEXT,
    data JSONB, -- Dữ liệu bổ sung
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Bảng wallet_transactions (Giao dịch ví)
CREATE TABLE wallet_transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('deposit', 'withdraw', 'donation_in', 'donation_out', 'refund')),
    amount DECIMAL(15,2) NOT NULL,
    balance_before DECIMAL(15,2) NOT NULL,
    balance_after DECIMAL(15,2) NOT NULL,
    description TEXT,
    reference_type VARCHAR(20), -- donation, withdrawal, etc.
    reference_id INTEGER,
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Bảng bank_info (Thống tin ngân hàng) users
CREATE TABLE BANK_INFO (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    bank_name VARCHAR(100) NOT NULL,
    account_number VARCHAR(20) NOT NULL,
    account_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 9. Bảng withdrawal_requests (Yêu cầu rút tiền)
CREATE TABLE withdrawal_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
    fee DECIMAL(10,2) DEFAULT 0.00,
    net_amount DECIMAL(15,2) NOT NULL,
    bank_info JSONB NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
    admin_note TEXT,
    processed_by INTEGER REFERENCES users(id),
    processed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Bảng categories (Danh mục streamer)
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    slug VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    icon_url VARCHAR(500),
    color VARCHAR(7), -- Hex color code
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Bảng profile_categories (Liên kết profile với danh mục)
CREATE TABLE profile_categories (
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, category_id)
);

-- 11. Bảng donation_goals (Mục tiêu donate)
CREATE TABLE donation_goals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, -- Chủ mục tiêu
    title VARCHAR(200) NOT NULL,
    description TEXT,
    target_amount DECIMAL(15,2) NOT NULL CHECK (target_amount > 0),
    current_amount DECIMAL(15,2) DEFAULT 0.00,
    start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    is_completed BOOLEAN DEFAULT FALSE,
    reward_description TEXT, -- Phần thưởng khi đạt mục tiêu
    goal_type VARCHAR(30) DEFAULT 'general' CHECK (goal_type IN ('general', 'equipment', 'charity', 'project', 'milestone')),
    visibility VARCHAR(20) DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'followers_only')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- 13. Bảng reports (Báo cáo vi phạm)
CREATE TABLE reports (
    id SERIAL PRIMARY KEY,
    reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reported_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    report_type VARCHAR(30) NOT NULL, -- spam, inappropriate_content, fraud, fake_profile, harassment
    target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('profile', 'donation', 'comment', 'goal')),
    target_id INTEGER, -- ID của đối tượng bị báo cáo
    reason TEXT NOT NULL,
    evidence JSONB, -- Screenshots, links, etc.
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'resolved', 'rejected')),
    admin_response TEXT,
    handled_by INTEGER REFERENCES users(id),
    handled_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. Bảng system_settings (Cài đặt hệ thống)
CREATE TABLE system_settings (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT,
    description TEXT,
    data_type VARCHAR(20) DEFAULT 'string', -- string, number, boolean, json
    updated_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ================================
-- TẠO CÁC INDEX ĐỂ TỐI ƯU HIỆU SUẤT
-- ================================

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);

CREATE INDEX idx_donation_profiles_user_id ON donation_profiles(user_id);
CREATE INDEX idx_donation_profiles_status ON donation_profiles(status);
CREATE INDEX idx_donation_profiles_content_type ON donation_profiles(content_type);
CREATE INDEX idx_donation_profiles_featured ON donation_profiles(featured);
CREATE INDEX idx_donation_profiles_verified ON donation_profiles(verified);

CREATE INDEX idx_donations_donor_id ON donations(donor_id);
CREATE INDEX idx_donations_recipient_id ON donations(recipient_id);
CREATE INDEX idx_donations_status ON donations(status);
CREATE INDEX idx_donations_created_at ON donations(created_at);
CREATE INDEX idx_donations_amount ON donations(amount);

CREATE INDEX idx_follows_follower_id ON follows(follower_id);
CREATE INDEX idx_follows_following_id ON follows(following_id);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);

CREATE INDEX idx_wallet_transactions_user_id ON wallet_transactions(user_id);
CREATE INDEX idx_wallet_transactions_type ON wallet_transactions(type);

CREATE INDEX idx_withdrawal_requests_user_id ON withdrawal_requests(user_id);
CREATE INDEX idx_withdrawal_requests_status ON withdrawal_requests(status);

-- ================================
-- TẠO CÁC TRIGGER ĐỂ TỰ ĐỘNG CẬP NHẬT
-- ================================

-- Trigger cập nhật updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_donation_profiles_updated_at BEFORE UPDATE ON donation_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ================================
-- DỮ LIỆU MẪU CƠ BẢN
-- ================================

-- Thêm các danh mục mặc định
INSERT INTO categories (name, slug, description, color, sort_order) VALUES
('Gaming', 'gaming', 'Trò chơi điện tử', '#FF6B6B', 1),
('Music', 'music', 'Âm nhạc', '#4ECDC4', 2),
('Art', 'art', 'Nghệ thuật', '#45B7D1', 3),
('Education', 'education', 'Giáo dục', '#96CEB4', 4),
('Technology', 'technology', 'Công nghệ', '#FFEAA7', 5),
('Lifestyle', 'lifestyle', 'Lối sống', '#DDA0DD', 6);

-- Thêm các phương thức thanh toán
INSERT INTO payment_methods (name, code, description, fee_percentage, min_amount) VALUES
('Chuyển khoản ngân hàng', 'bank_transfer', 'Chuyển khoản qua ngân hàng', 0.0000, 10000),
('MoMo', 'momo', 'Thanh toán qua ví MoMo', 0.0200, 5000),
('ZaloPay', 'zalopay', 'Thanh toán qua ZaloPay', 0.0200, 5000),
('VNPay', 'vnpay', 'Thanh toán qua VNPay', 0.0250, 10000);

-- Thêm cài đặt hệ thống mặc định
INSERT INTO system_settings (key, value, description, data_type) VALUES
('site_name', 'DonateVN', 'Tên trang web', 'string'),
('min_donation_amount', '1000', 'Số tiền donate tối thiểu (VND)', 'number'),
('max_donation_amount', '10000000', 'Số tiền donate tối đa (VND)', 'number'),
('withdrawal_fee_percentage', '0.02', 'Phí rút tiền (%)', 'number'),
('min_withdrawal_amount', '50000', 'Số tiền rút tối thiểu (VND)', 'number'),
('max_withdrawal_amount', '50000000', 'Số tiền rút tối đa (VND)', 'number');




-- ================================
-- Tạo function cập nhật updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW(); -- cập nhật thời gian hiện tại
   RETURN NEW;
END;
$$ language 'plpgsql';

-- Tạo trigger gắn vào bảng (ví dụ: users)
CREATE TRIGGER update_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
