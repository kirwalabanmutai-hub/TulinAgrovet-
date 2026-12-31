USE tulin_agrovet;

CREATE TABLE IF NOT EXISTS career_applications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  application_type ENUM('job','internship','attachment') NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  role_interest VARCHAR(150) NOT NULL,
  institution VARCHAR(180) NULL,
  cover_letter TEXT NULL,
  resume_storage_name VARCHAR(100) NOT NULL,
  resume_original_name VARCHAR(255) NOT NULL,
  resume_mime_type VARCHAR(120) NOT NULL,
  resume_size_bytes INT UNSIGNED NOT NULL,
  status ENUM('new','reviewing','shortlisted','interviewed','accepted','declined') NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_career_applications_status_created (status, created_at),
  INDEX idx_career_applications_type (application_type),
  INDEX idx_career_applications_email (email)
) ENGINE=InnoDB;
