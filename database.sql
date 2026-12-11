-- RaffleTanaw. Safe to import twice (drops and recreates its tables). Sample data only.
DROP TABLE IF EXISTS draws, tickets, raffle_sellers, prizes, raffles, users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','seller','buyer') NOT NULL
) ENGINE=InnoDB;

CREATE TABLE raffles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  draw_date DATE NOT NULL
) ENGINE=InnoDB;

CREATE TABLE prizes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  raffle_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  FOREIGN KEY (raffle_id) REFERENCES raffles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE raffle_sellers (
  raffle_id INT NOT NULL,
  seller_id INT NOT NULL,
  PRIMARY KEY (raffle_id, seller_id),
  FOREIGN KEY (raffle_id) REFERENCES raffles(id) ON DELETE CASCADE,
  FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  raffle_id INT NOT NULL,
  number INT NOT NULL,
  buyer_id INT NOT NULL,
  seller_id INT NOT NULL,
  UNIQUE (raffle_id, number),
  FOREIGN KEY (raffle_id) REFERENCES raffles(id),
  FOREIGN KEY (buyer_id) REFERENCES users(id),
  FOREIGN KEY (seller_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- A voided draw keeps its ticket (never drawn again) and frees the prize (prize_id = NULL).
CREATE TABLE draws (
  id INT AUTO_INCREMENT PRIMARY KEY,
  raffle_id INT NOT NULL,
  prize_id INT NULL UNIQUE,
  ticket_id INT NOT NULL UNIQUE,
  note VARCHAR(200) NOT NULL DEFAULT '',
  drawn_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (raffle_id) REFERENCES raffles(id),
  FOREIGN KEY (prize_id) REFERENCES prizes(id),
  FOREIGN KEY (ticket_id) REFERENCES tickets(id)
) ENGINE=InnoDB;

-- Demo accounts, password: password
INSERT INTO users (id, name, email, password_hash, role) VALUES
(1,'Admin','admin@raffle.test','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','admin'),
(2,'Seller','seller@raffle.test','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','seller'),
(3,'Buyer','buyer@raffle.test','$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','buyer');
INSERT INTO raffles VALUES (1,'Bagong Tanaw Charity Raffle','2026-12-20');
INSERT INTO prizes (raffle_id, name) VALUES (1,'Rice cooker'),(1,'Electric fan');
INSERT INTO raffle_sellers VALUES (1,2);
INSERT INTO tickets (raffle_id, number, buyer_id, seller_id) VALUES (1,1,3,2),(1,2,3,2),(1,3,3,2);
