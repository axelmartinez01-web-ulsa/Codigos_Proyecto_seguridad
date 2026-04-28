-- ============================================================
-- BASE DE DATOS OPTIMIZADA PARA POSTGRESQL - SISTEMA ULSA
-- Versión: 3.0 (Anti-redundancia + UUIDs)
-- Fecha: 2026-04-27
-- ============================================================

-- Habilitar extensión UUID
DROP EXTENSION IF EXISTS "uuid-ossp" CASCADE;
CREATE EXTENSION "uuid-ossp";

-- Limpieza de objetos existentes (en orden inverso)
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS memberships CASCADE;
DROP TABLE IF EXISTS clubs CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP SEQUENCE IF EXISTS seq_club_code CASCADE;
DROP SEQUENCE IF EXISTS seq_user_code CASCADE;

-- ============================================================
-- SECUENCIAS PERSONALIZADAS PARA CÓDIGOS
-- ============================================================

CREATE SEQUENCE seq_user_code START WITH 1000;
CREATE SEQUENCE seq_club_code START WITH 100;

-- ============================================================
-- CREACIÓN DE TABLAS CON UUID + BIGSERIAL
-- ============================================================

-- Tabla de roles con UUID primario
CREATE TABLE roles (
    id BIGSERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE,
    name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    code VARCHAR(20) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Tabla de usuarios con UUID y código único
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE,
    user_code VARCHAR(20) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    institutional_email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20) UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    role_id BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
);

-- Tabla de clubes con UUID y código único
CREATE TABLE clubs (
    id BIGSERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE,
    club_code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    responsible_user_id BIGINT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    FOREIGN KEY (responsible_user_id) REFERENCES users(id) ON DELETE RESTRICT
);

-- Tabla de membresías con UUID y constraint compuesto
CREATE TABLE memberships (
    id BIGSERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE,
    user_id BIGINT NOT NULL,
    club_id BIGINT NOT NULL,
    membership_code VARCHAR(20) NOT NULL UNIQUE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    left_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    role_in_club VARCHAR(50) DEFAULT 'Miembro',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (club_id) REFERENCES clubs(id) ON DELETE CASCADE,
    UNIQUE(user_id, club_id)
);

-- Tabla de sesiones con UUID
CREATE TABLE sessions (
    id BIGSERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE,
    session_code VARCHAR(20) NOT NULL UNIQUE,
    club_id BIGINT NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    location VARCHAR(50) NOT NULL,
    topic VARCHAR(150),
    description TEXT,
    max_attendees INT DEFAULT 30,
    is_cancelled BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (club_id) REFERENCES clubs(id) ON DELETE CASCADE,
    UNIQUE(club_id, date, start_time)
);

-- Tabla de notificaciones con UUID
CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE,
    notification_code VARCHAR(30) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    session_id BIGINT,
    club_id BIGINT,
    message TEXT NOT NULL,
    notification_type VARCHAR(30) DEFAULT 'general',
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    priority VARCHAR(20) DEFAULT 'normal',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL,
    FOREIGN KEY (club_id) REFERENCES clubs(id) ON DELETE SET NULL
);

-- ============================================================
-- ÍNDICES PARA OPTIMIZACIÓN (INCLUYE UUIDs)
-- ============================================================

-- Índices en roles
CREATE INDEX idx_roles_uuid ON roles(uuid);
CREATE INDEX idx_roles_code ON roles(code);
CREATE INDEX idx_roles_name ON roles(name);

-- Índices en users
CREATE INDEX idx_users_uuid ON users(uuid);
CREATE INDEX idx_users_code ON users(user_code);
CREATE INDEX idx_users_email ON users(institutional_email);
CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_users_active ON users(is_active);
CREATE INDEX idx_users_phone ON users(phone);

-- Índices en clubs
CREATE INDEX idx_clubs_uuid ON clubs(uuid);
CREATE INDEX idx_clubs_code ON clubs(club_code);
CREATE INDEX idx_clubs_responsible ON clubs(responsible_user_id);
CREATE INDEX idx_clubs_name ON clubs(name);

-- Índices en memberships
CREATE INDEX idx_memberships_uuid ON memberships(uuid);
CREATE INDEX idx_memberships_code ON memberships(membership_code);
CREATE INDEX idx_memberships_user ON memberships(user_id);
CREATE INDEX idx_memberships_club ON memberships(club_id);
CREATE INDEX idx_memberships_active ON memberships(is_active);

-- Índices en sessions
CREATE INDEX idx_sessions_uuid ON sessions(uuid);
CREATE INDEX idx_sessions_code ON sessions(session_code);
CREATE INDEX idx_sessions_club ON sessions(club_id);
CREATE INDEX idx_sessions_date ON sessions(date);
CREATE INDEX idx_sessions_unique ON sessions(club_id, date, start_time);

-- Índices en notifications
CREATE INDEX idx_notifications_uuid ON notifications(uuid);
CREATE INDEX idx_notifications_code ON notifications(notification_code);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(is_read);
CREATE INDEX idx_notifications_sent ON notifications(sent_at);

-- ============================================================
-- INSERCIÓN DE ROLES (CON CÓDIGOS ÚNICOS)
-- ============================================================

INSERT INTO roles (name, description, code) VALUES
('Administrador', 'Control total del sistema', 'ROL-001'),
('Responsable', 'Encargado de gestionar un club', 'ROL-002'),
('Estudiante', 'Miembro regular del club', 'ROL-003'),
('Supervisor', 'Supervisa múltiples clubes', 'ROL-004'),
('Jefe de Carrera', 'Supervisión académica de carrera', 'ROL-005'),
('Decano', 'Nivel estratégico de facultad', 'ROL-006');

-- ============================================================
-- INSERCIÓN DE USUARIOS (CON CÓDIGOS ÚNICOS)
-- ============================================================

INSERT INTO users (user_code, first_name, last_name, institutional_email, password_hash, phone, is_active, role_id) VALUES
('USR-1000', 'Juan', 'Perez', 'juan.perez@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50587654321', true, 2),
('USR-1001', 'Alejandro Ismael', 'Cortez Zapata', 'ismael.cortez@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50581234567', true, 3),
('USR-1002', 'David Antonio', 'Navarrete Juarez', 'david.navarrete@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50581234568', true, 3),
('USR-1003', 'Axel Francisco', 'Martinez Salinas', 'axel.martinez@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50581234569', true, 3),
('USR-1004', 'Herson Eduardo', 'Guzman Castillo', 'herson.guzman@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50581234570', true, 4),
('USR-1005', 'Christian Eduardo', 'Toval Ruiz', 'christian.toval@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50581234571', true, 4),
('USR-1006', 'Carlos', 'Lopez', 'carlos.lopez@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50581234572', true, 5),
('USR-1007', 'Maria', 'Gomez', 'maria.gomez@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50581234573', true, 5),
('USR-1008', 'Decano', 'Facultad Ingenieria', 'decano@ulsa.edu.ni', '$2b$10$abcdefghijklmnopqrstuv', '+50581234574', true, 6);

-- ============================================================
-- INSERCIÓN DE CLUBES (CON CÓDIGOS ÚNICOS)
-- ============================================================

INSERT INTO clubs (club_code, name, description, responsible_user_id) VALUES
('CLUB-100', 'Club de Electronica', 'Tecnología y circuitos electrónicos', 1),
('CLUB-101', 'Club de Programacion', 'Desarrollo de software y algoritmos', 1),
('CLUB-102', 'Club de Matematica', 'Análisis matemático y lógica', 1),
('CLUB-103', 'Coro Estudiantil', 'Actividad musical y coral', 1);

-- ============================================================
-- INSERCIÓN DE MEMBRESÍAS (CON CÓDIGOS ÚNICOS)
-- ============================================================

INSERT INTO memberships (membership_code, user_id, club_id, role_in_club, is_active) VALUES
('MBR-1000', 2, 1, 'Vicepresidente', true),
('MBR-1001', 2, 2, 'Secretario', true),
('MBR-1002', 3, 2, 'Presidente', true),
('MBR-1003', 4, 1, 'Tesorero', true),
('MBR-1004', 3, 3, 'Miembro', true);

-- ============================================================
-- INSERCIÓN DE SESIONES (CON CÓDIGOS ÚNICOS)
-- ============================================================

INSERT INTO sessions (session_code, club_id, date, start_time, end_time, location, topic, description, max_attendees) VALUES
('SES-1000', 1, '2026-04-01', '10:00:00', '12:00:00', 'A102', 'Práctica electrónica básica', 'Introducción a componentes electrónicos', 25),
('SES-1001', 2, '2026-04-02', '14:00:00', '16:00:00', 'F201', 'Algoritmos de ordenamiento', 'Bubble sort y Quick sort', 30),
('SES-1002', 3, '2026-04-03', '15:00:00', '17:00:00', 'D104', 'Cálculo diferencial', 'Límites y derivadas', 20),
('SES-1003', 1, '2026-04-10', '10:00:00', '12:00:00', 'A102', 'Circuitos serie-paralelo', 'Práctica de circuitos', 25),
('SES-1004', 2, '2026-04-12', '14:00:00', '16:00:00', 'F201', 'Estructuras de datos', 'Listas enlazadas', 30);

-- ============================================================
-- INSERCIÓN DE NOTIFICACIONES (CON CÓDIGOS ÚNICOS)
-- ============================================================

INSERT INTO notifications (notification_code, user_id, session_id, club_id, message, notification_type, priority) VALUES
('NOT-100000', 2, 1, 1, 'Cambio de horario en Club de Electrónica - Nueva fecha: 2026-04-15', 'session', 'high'),
('NOT-100001', 3, 2, 2, 'Sesión de Programación confirmada para mañana', 'session', 'normal'),
('NOT-100002', 4, 1, 1, 'Nueva práctica de Electrónica programada', 'session', 'normal'),
('NOT-100003', 2, NULL, 1, 'Bienvenido al Club de Electrónica', 'welcome', 'low'),
('NOT-100004', 5, NULL, NULL, 'Nuevo club registrado: Club de Robótica', 'system', 'normal');

-- ============================================================
-- VISTAS ÚTILES PARA CONSULTAS (CON CÓDIGOS ÚNICOS)
-- ============================================================

-- Vista de miembros activos por club
CREATE OR REPLACE VIEW v_active_members AS
SELECT 
    c.club_code,
    c.name AS club_name,
    u.user_code,
    u.first_name || ' ' || u.last_name AS member_name,
    u.institutional_email,
    m.membership_code,
    m.role_in_club,
    m.joined_at
FROM memberships m
JOIN users u ON m.user_id = u.id
JOIN clubs c ON m.club_id = c.id
WHERE m.is_active = true AND u.is_active = true;

-- Vista de sesiones próximas
CREATE OR REPLACE VIEW v_upcoming_sessions AS
SELECT 
    c.club_code,
    c.name AS club_name,
    s.session_code,
    s.date,
    s.start_time,
    s.end_time,
    s.location,
    s.topic
FROM sessions s
JOIN clubs c ON s.club_id = c.id
WHERE s.date >= CURRENT_DATE AND s.is_cancelled = false
ORDER BY s.date, s.start_time;

-- Vista de notificaciones por leer
CREATE OR REPLACE VIEW v_unread_notifications AS
SELECT 
    n.notification_code,
    u.user_code,
    u.first_name || ' ' || u.last_name AS user_name,
    n.message,
    n.notification_type,
    n.priority,
    n.sent_at
FROM notifications n
JOIN users u ON n.user_id = u.id
WHERE n.is_read = false
ORDER BY n.priority DESC, n.sent_at DESC;

-- ============================================================
-- FUNCIONES ÚTILES (ANTI-REDUNDANCIA)
-- ============================================================

-- Función para generar código de usuario automático
CREATE OR REPLACE FUNCTION generate_user_code()
RETURNS TRIGGER AS $$
BEGIN
    NEW.user_code := 'USR-' || nextval('seq_user_code');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Función para generar código de club automático
CREATE OR REPLACE FUNCTION generate_club_code()
RETURNS TRIGGER AS $$
BEGIN
    NEW.club_code := 'CLUB-' || nextval('seq_club_code');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Función para actualizar timestamp
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para auto-generación de códigos
CREATE TRIGGER trigger_users_code
    BEFORE INSERT ON users
    FOR EACH ROW
    WHEN (NEW.user_code IS NULL)
    EXECUTE FUNCTION generate_user_code();

CREATE TRIGGER trigger_clubs_code
    BEFORE INSERT ON clubs
    FOR EACH ROW
    WHEN (NEW.club_code IS NULL)
    EXECUTE FUNCTION generate_club_code();

-- Triggers para actualizar updated_at
CREATE TRIGGER trigger_roles_updated
    BEFORE UPDATE ON roles
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trigger_users_updated
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trigger_clubs_updated
    BEFORE UPDATE ON clubs
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trigger_sessions_updated
    BEFORE UPDATE ON sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- ============================================================
-- COMENTARIOS MEJORADOS
-- ============================================================

COMMENT ON TABLE roles IS 'Tabla de roles del sistema con UUID único';
COMMENT ON TABLE users IS 'Usuarios del sistema ULSA con código único';
COMMENT ON TABLE clubs IS 'Clubes estudiantiles con código único';
COMMENT ON TABLE memberships IS 'Membresías con código único (evita duplicados)';
COMMENT ON TABLE sessions IS 'Sesiones programadas con código único';
COMMENT ON TABLE notifications IS 'Notificaciones con código único';

COMMENT ON COLUMN roles.uuid IS 'Identificador único universal';
COMMENT ON COLUMN users.uuid IS 'Identificador único universal';
COMMENT ON COLUMN users.user_code IS 'Código legible único por usuario';
COMMENT ON COLUMN clubs.uuid IS 'Identificador único universal';
COMMENT ON COLUMN clubs.club_code IS 'Código legible único por club';
COMMENT ON COLUMN memberships.uuid IS 'Identificador único universal';
COMMENT ON COLUMN memberships.membership_code IS 'Código único de membresía';
COMMENT ON COLUMN sessions.uuid IS 'Identificador único universal';
COMMENT ON COLUMN sessions.session_code IS 'Código único de sesión';
COMMENT ON COLUMN notifications.uuid IS 'Identificador único universal';
COMMENT ON COLUMN notifications.notification_code IS 'Código único de notificación';