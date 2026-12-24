-- Migration 001: persistent login/MFA attempt log for rate limiting
CREATE TABLE IF NOT EXISTS login_attempts (
  id CHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  ip_address VARCHAR(45) NULL,
  kind VARCHAR(20) NOT NULL DEFAULT 'login',
  success TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_attempts_email_created (email, created_at),
  INDEX idx_login_attempts_ip_created (ip_address, created_at),
  INDEX idx_login_attempts_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
