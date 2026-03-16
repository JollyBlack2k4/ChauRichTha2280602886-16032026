-- Create Reservations Table
CREATE TABLE IF NOT EXISTS reservations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  status ENUM('pending', 'confirmed', 'completed', 'cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- Create Reservation Items Table
CREATE TABLE IF NOT EXISTS reservation_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  reservation_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  INDEX idx_reservation_id (reservation_id),
  INDEX idx_product_id (product_id)
);

-- Create Products Table (if not exists)
CREATE TABLE IF NOT EXISTS products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  stock INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_name (name)
);

-- Create Users Table (if not exists)
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(255) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Sample data for testing
-- INSERT INTO users (username, email, password) VALUES 
-- ('user1', 'user1@example.com', 'password123'),
-- ('user2', 'user2@example.com', 'password456');

-- INSERT INTO products (name, description, price, stock) VALUES 
-- ('Product 1', 'Description for product 1', 100.00, 50),
-- ('Product 2', 'Description for product 2', 150.00, 30),
-- ('Product 3', 'Description for product 3', 200.00, 20);

-- INSERT INTO reservations (user_id, total_price, status) VALUES 
-- (1, 300.00, 'pending'),
-- (2, 150.00, 'confirmed');

-- INSERT INTO reservation_items (reservation_id, product_id, quantity, price) VALUES 
-- (1, 1, 2, 100.00),
-- (1, 2, 1, 150.00),
-- (2, 3, 1, 200.00);
