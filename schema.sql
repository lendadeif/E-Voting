CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'student')),
    has_voted INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS candidates (
    candidate_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    bio TEXT,
    election_id INTEGER
);
CREATE TABLE IF NOT EXISTS elections (
    election_id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    start_date TEXT,
    end_date TEXT,
    status TEXT DEFAULT 'open' CHECK(status IN ('open', 'closed'))
);

CREATE TABLE IF NOT EXISTS votes (
    vote_id INTEGER PRIMARY KEY AUTOINCREMENT,
    voter_id INTEGER NOT NULL,
    candidate_id INTEGER NOT NULL,
    election_id INTEGER NOT NULL,
    voted_at TEXT DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (voter_id) REFERENCES users(user_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    FOREIGN KEY (election_id) REFERENCES elections(election_id),

    UNIQUE(voter_id, election_id)
);

INSERT OR IGNORE INTO users (user_id, name, email, password, role, has_voted) VALUES
(1, 'Admin User', 'admin@mail.com', '123456', 'admin', 0),
(2, 'Sara Ali Mohamed', 'sara@mail.com', '123456', 'student', 0),
(3, 'Ahmed Mahmoud Hassan', 'ahmed@mail.com', '123456', 'student', 0),
(4, 'Mona Ibrahim Youssef', 'mona@mail.', '123456', 'student', 0),
(5, 'Omar Khaled Saeed', 'omar@mail.com', '123456', 'student', 0),
(6, 'Nour Tarek Mostafa', 'nour@mail.com', '123456', 'student', 0),
(7, 'Yara Ahmed Ali', 'yara@mail.com', '123456', 'student', 0),
(8, 'Mohamed Adel Fathy', 'mohamed@mail.com', '123456', 'student', 0),
(9, 'Hana Samir Nabil', 'hana@mail.com', '123456', 'student', 0),
(10, 'Khaled Hossam ElDin', 'khaled@mail.com', '123456', 'student', 0),
(11, 'Aya Mostafa Farouk', 'aya@mail.com', '123456', 'student', 0),
(12, 'Salma Tamer Hassan', 'salma@mail.com', '123456', 'student', 0),
(13, 'Karim Essam Fawzy', 'karim@mail.com', '123456', 'student', 0),
(14, 'Farah Hany Mahmoud', 'farah@mail.com', '123456', 'student', 0),
(15, 'Ali Sherif Gamal', 'ali@mail.com', '123456', 'student', 0),
(16, 'Rana Ashraf Youssef', 'rana@mail.com', '123456', 'student', 0),
(17, 'Mahmoud Nader Saad', 'mahmoud@mail.com', '123456', 'student', 0),
(18, 'Laila Reda Mohamed', 'laila.student@mail.com', '123456', 'student', 0),
(19, 'Youssef Amr Mostafa', 'youssef.student@mail.com', '123456', 'student', 0),
(20, 'Nada Wael Ibrahim', 'nada@mail.com', '123456', 'student', 0),
(21, 'Tarek Adel Hassan', 'tarek@mail.com', '123456', 'student', 0),
(22, 'Reem Khaled Ali', 'reem@mail.com', '123456', 'student', 0),
(23, 'Hossam Samy Fathy', 'hossam@mail.com', '123456', 'student', 0),
(24, 'Dina Mostafa Ahmed', 'dina@mail.com', '123456', 'student', 0),
(25, 'Amr Saeed Mahmoud', 'amr@mail.com', '123456', 'student', 0),
(26, 'Menna Tarek Hassan', 'menna@mail.com', '123456', 'student', 0),
(27, 'Ola Ibrahim Nabil', 'ola@mail.com', '123456', 'student', 0),
(28, 'Mostafa Ahmed Khaled', 'mostafa@mail.com', '123456', 'student', 0),
(29, 'Fatma Ali Mahmoud', 'fatma@mail.com', '123456', 'student', 0),
(30, 'Hany Gamal Saeed', 'hany@mailcom.com', '123456', 'student', 0),
(31, 'Doaa Sherif Hassan', 'doaa@mail.com', '123456', 'student', 0),
(32, 'Basma Khaled Ibrahim', 'basma@mail.com', '123456', 'student', 0),
(33, 'Sherif Adel Mostafa', 'sherif@mail.com', '123456', 'student', 0),
(34, 'Nadia Samir Ali', 'nadia@mail.com', '123456', 'student', 0),
(35, 'Islam Mahmoud Hassan', 'islam@mail.com', '123456', 'student', 0),
(36, 'Marwa Hossam Fathy', 'marwa@mail.com', '123456', 'student', 0),
(37, 'Eman Tarek Ahmed', 'eman@mail.com', '123456', 'student', 0),
(38, 'Wael Khaled Saeed', 'wael@mail.com', '123456', 'student', 0),
(39, 'Ghada Mostafa Ali', 'ghada@mail.com', '123456', 'student', 0),
(40, 'Sayed Ibrahim Hassan', 'sayed@mail.com', '123456', 'student', 0),
(41, 'Rasha Ahmed Mahmoud', 'rasha@mail.com', '123456', 'student', 0),
(42, 'Yasmine Tamer Ali', 'yasmine@mail.com', '123456', 'student', 0),
(43, 'Adel Nabil Hassan', 'adel@mail.com', '123456', 'student', 0),
(44, 'Noha Mostafa Ibrahim', 'noha@mail.com', '123456', 'student', 0),
(45, 'Hesham Khaled Ahmed', 'hesham@mail.com', '123456', 'student', 0),
(46, 'Abeer Mahmoud Ali', 'abeer@mail.com', '123456', 'student', 0),
(47, 'Samir Hassan Saeed', 'samir@mail.com', '123456', 'student', 0),
(48, 'Dalia Ahmed Ibrahim', 'dalia@mail.com', '123456', 'student', 0),
(49, 'Magdy Mostafa Hassan', 'magdy@mail.com', '123456', 'student', 0),
(50, 'Sahar Tarek Ali', 'sahar@mail.com', '123456', 'student', 0),
(51, 'Fady Nader Mahmoud', 'fady@mail.com', '123456', 'student', 0);


INSERT OR IGNORE INTO elections (election_id, title, start_date, end_date, status) VALUES
(1, 'Student Union Election 2026', '2026-04-01', '2026-04-30', 'open');

INSERT OR IGNORE INTO candidates (candidate_id, name, bio, election_id) VALUES
(1, 'Omar Khaled', 'Focused on improving student activities and campus life.', 1),
(2, 'Laila Ahmed', 'Aims to enhance academic support and student services.', 1),
(3, 'Youssef Samir', 'Interested in organizing events, workshops, and student opportunities.', 1);