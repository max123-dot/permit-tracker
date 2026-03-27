CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  company_id INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE companies (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE projects (
  id SERIAL PRIMARY KEY,
  company_id INTEGER REFERENCES companies(id),
  name VARCHAR(255) NOT NULL,
  client_name VARCHAR(255),
  address VARCHAR(255),
  city VARCHAR(255),
  state VARCHAR(255),
  start_date DATE,
  completion_date DATE,
  project_manager VARCHAR(255)
);

CREATE TABLE permits (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  permit_type VARCHAR(100),
  permit_number VARCHAR(100),
  status VARCHAR(50) DEFAULT 'Draft',
  submission_date DATE,
  approval_date DATE,
  expiration_date DATE,
  inspector VARCHAR(255),
  notes TEXT
);

CREATE TABLE inspections (
  id SERIAL PRIMARY KEY,
  permit_id INTEGER REFERENCES permits(id) ON DELETE CASCADE,
  inspection_type VARCHAR(100),
  date DATE,
  time TIME,
  inspector VARCHAR(255),
  status VARCHAR(50) DEFAULT 'Scheduled'
);

CREATE TABLE documents (
  id SERIAL PRIMARY KEY,
  permit_id INTEGER REFERENCES permits(id) ON DELETE CASCADE,
  file_url VARCHAR(500) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Note: company_id FK on users needs to be added after companies table is created, or setup like this sequentially.
-- Wait, I should alter table users add constraint fk_company foreign key (company_id) references companies(id);

ALTER TABLE users ADD CONSTRAINT fk_company FOREIGN KEY (company_id) REFERENCES companies(id);

-- Optional: Seed Data
INSERT INTO companies (name) VALUES ('Acme Construction');
-- User password can be hashed here or via app. Will do via app.
