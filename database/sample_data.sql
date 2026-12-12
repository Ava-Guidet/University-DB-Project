CREATE DATABASE IF NOT EXISTS UniversityRecords;

USE UniversityRecords;

-- Create tables 
CREATE TABLE Department (
    name VARCHAR(100) PRIMARY KEY,
    location VARCHAR(100),
    chair VARCHAR(100) UNIQUE
);

CREATE TABLE Course (
    departmentName VARCHAR(100),
    number INT,
    title VARCHAR(100),
    credits INT,
    description VARCHAR(255),

    PRIMARY KEY (departmentName, number),

    FOREIGN KEY (departmentName)
        REFERENCES Department(name)
);

CREATE TABLE Section (
    departmentName VARCHAR(100),
    courseNumber INT,
    id INT,
    semester VARCHAR(20),
    year INT,

    PRIMARY KEY (departmentName, courseNumber, id),

    FOREIGN KEY (departmentName, courseNumber)
        REFERENCES Course(departmentName, number)
);

CREATE TABLE Instructor (
    id INT PRIMARY KEY,
    name VARCHAR(100),
    address VARCHAR(200),
    email VARCHAR(100)
);

CREATE TABLE Student (
    id INT PRIMARY KEY,
    name VARCHAR(100),
    address VARCHAR(200),
    gpa DECIMAL(3,2)
);

CREATE TABLE WorksIn (
    instructorId INT PRIMARY KEY,
    departmentName VARCHAR(100),

    FOREIGN KEY (instructorId)
        REFERENCES Instructor(id),

    FOREIGN KEY (departmentName)
        REFERENCES Department(name)
);

CREATE TABLE MajorsIn (
    studentId INT,
    departmentName VARCHAR(100),

    PRIMARY KEY (studentId, departmentName),

    FOREIGN KEY (studentId)
        REFERENCES Student(id),

    FOREIGN KEY (departmentName)
        REFERENCES Department(name)
);

CREATE TABLE MinorsIn (
    studentId INT,
    departmentName VARCHAR(100),

    PRIMARY KEY (studentId, departmentName),

    FOREIGN KEY (studentId)
        REFERENCES Student(id),

    FOREIGN KEY (departmentName)
        REFERENCES Department(name)
);

CREATE TABLE TeachesA (
    departmentName VARCHAR(100),
    courseNumber INT,
    sectionId INT,
    instructorId INT,

    PRIMARY KEY (
        departmentName,
        courseNumber,
        sectionId
    ),

    FOREIGN KEY (
        departmentName,
        courseNumber,
        sectionId
    )
        REFERENCES Section(
            departmentName,
            courseNumber,
            id
        ),

    FOREIGN KEY (instructorId)
        REFERENCES Instructor(id)
);

CREATE TABLE EnrolledIn (
    departmentName VARCHAR(100),
    courseNumber INT,
    sectionId INT,
    studentId INT,

    PRIMARY KEY (
        departmentName,
        courseNumber,
        sectionId,
        studentId
    ),

    FOREIGN KEY (
        departmentName,
        courseNumber,
        sectionId
    )
        REFERENCES Section(
            departmentName,
            courseNumber,
            id
        ),

    FOREIGN KEY (studentId)
        REFERENCES Student(id)
);

CREATE TABLE HasA (
    studentId INT,
    instructorId INT,

    PRIMARY KEY (studentId, instructorId),

    FOREIGN KEY (studentId)
        REFERENCES Student(id),

    FOREIGN KEY (instructorId)
        REFERENCES Instructor(id)
);

-- Fill tables

INSERT INTO Department(name, location, chair)
VALUES
('Computer Science', 'Science Building', 'Dr. Chen'),
('Mathematics', 'Academic Hall', 'Dr. Wilson'),
('Biology', 'Science Center', 'Dr. Patel'),
('Chemistry', 'Science Center', 'Dr. Brown'),
('Physics', 'Science Building', 'Dr. Davis'),
('English', 'Humanities Hall', 'Dr. Taylor'),
('History', 'Humanities Hall', 'Dr. Johnson'),
('Economics', 'Business Building', 'Dr. Martinez'),
('Psychology', 'Social Science Hall', 'Dr. Anderson'),
('Art', 'Fine Arts Building', 'Dr. Thomas');


INSERT INTO Course(departmentName, number, title, credits, description)
VALUES
('Computer Science', 101, 'Introduction to Programming', 4, 'Basic programming concepts'),
('Computer Science', 363, 'Database Systems', 3, 'Relational databases and SQL'),
('Mathematics', 101, 'Calculus I', 4, 'Introduction to calculus'),
('Biology', 101, 'General Biology', 4, 'Introduction to biological systems'),
('Chemistry', 101, 'General Chemistry', 4, 'Introduction to chemical principles'),
('Physics', 101, 'Physics I', 4, 'Introduction to mechanics'),
('English', 101, 'English Composition', 3, 'Academic writing'),
('History', 101, 'American History', 3, 'History of the United States'),
('Economics', 101, 'Microeconomics', 3, 'Introduction to economic theory'),
('Psychology', 101, 'Introduction to Psychology', 3, 'Study of human behavior'),
('Art', 101, 'Introduction to Art', 3, 'Basic artistic principles');


INSERT INTO Section(departmentName, courseNumber, id, semester, year)
VALUES
('Computer Science', 101, 1, 'Fall', 2026),
('Computer Science', 363, 1, 'Fall', 2026),
('Mathematics', 101, 1, 'Fall', 2026),
('Biology', 101, 1, 'Fall', 2026),
('Chemistry', 101, 1, 'Fall', 2026),
('Physics', 101, 1, 'Fall', 2026),
('English', 101, 1, 'Fall', 2026),
('History', 101, 1, 'Fall', 2026),
('Economics', 101, 1, 'Fall', 2026),
('Psychology', 101, 1, 'Fall', 2026),
('Art', 101, 1, 'Fall', 2026);


INSERT INTO Instructor(id, name, address, email)
VALUES
(201, 'Michael Chen', '15 Beacon St, Boston, MA', 'mchen@university.edu'),
(202, 'Sarah Wilson', '22 Commonwealth Ave, Boston, MA', 'swilson@university.edu'),
(203, 'Priya Patel', '35 Boylston St, Boston, MA', 'ppatel@university.edu'),
(204, 'David Brown', '48 Tremont St, Boston, MA', 'dbrown@university.edu'),
(205, 'Emily Davis', '61 Newbury St, Boston, MA', 'edavis@university.edu'),
(206, 'James Taylor', '74 Huntington Ave, Boston, MA', 'jtaylor@university.edu'),
(207, 'Robert Johnson', '87 Massachusetts Ave, Boston, MA', 'rjohnson@university.edu'),
(208, 'Maria Martinez', '90 Charles St, Boston, MA', 'mmartinez@university.edu'),
(209, 'Lisa Anderson', '102 Columbus Ave, Boston, MA', 'landerson@university.edu'),
(210, 'Daniel Thomas', '115 Cambridge St, Boston, MA', 'dthomas@university.edu');


INSERT INTO Student(id, name, address, gpa)
VALUES
(1001, 'John Smith', '12 Beacon St, Boston, MA', 3.50),
(1002, 'Emma Johnson', '25 Commonwealth Ave, Boston, MA', 3.80),
(1003, 'Liam Williams', '38 Boylston St, Boston, MA', 3.20),
(1004, 'Olivia Brown', '41 Tremont St, Boston, MA', 3.90),
(1005, 'Noah Davis', '54 Newbury St, Boston, MA', 2.90),
(1006, 'Sophia Miller', '67 Huntington Ave, Boston, MA', 3.70),
(1007, 'James Wilson', '70 Massachusetts Ave, Boston, MA', 3.10),
(1008, 'Isabella Moore', '83 Charles St, Boston, MA', 3.60),
(1009, 'Benjamin Taylor', '96 Columbus Ave, Boston, MA', 2.80),
(1010, 'Mia Anderson', '109 Cambridge St, Boston, MA', 3.95),
(1011, 'Lucas Martin', '120 Beacon St, Boston, MA', 3.40),
(1012, 'Charlotte Lee', '133 Newbury St, Boston, MA', 3.75);


INSERT INTO WorksIn(instructorId, departmentName)
VALUES
(201, 'Computer Science'),
(202, 'Mathematics'),
(203, 'Biology'),
(204, 'Chemistry'),
(205, 'Physics'),
(206, 'English'),
(207, 'History'),
(208, 'Economics'),
(209, 'Psychology'),
(210, 'Art');


INSERT INTO MajorsIn(studentId, departmentName)
VALUES
(1001, 'Computer Science'),
(1002, 'Computer Science'),
(1003, 'Mathematics'),
(1004, 'Biology'),
(1005, 'Chemistry'),
(1006, 'Physics'),
(1007, 'English'),
(1008, 'History'),
(1009, 'Economics'),
(1010, 'Psychology'),
(1011, 'Art'),
(1012, 'Computer Science');


INSERT INTO MinorsIn(studentId, departmentName)
VALUES
(1001, 'Mathematics'),
(1002, 'Economics'),
(1003, 'Computer Science'),
(1004, 'Psychology'),
(1005, 'Biology'),
(1006, 'Mathematics'),
(1007, 'History'),
(1008, 'English'),
(1009, 'Computer Science'),
(1010, 'Biology'),
(1011, 'History'),
(1012, 'Art');


INSERT INTO TeachesA(departmentName, courseNumber, sectionId, instructorId)
VALUES
('Computer Science', 101, 1, 201),
('Computer Science', 363, 1, 201),
('Mathematics', 101, 1, 202),
('Biology', 101, 1, 203),
('Chemistry', 101, 1, 204),
('Physics', 101, 1, 205),
('English', 101, 1, 206),
('History', 101, 1, 207),
('Economics', 101, 1, 208),
('Psychology', 101, 1, 209),
('Art', 101, 1, 210);


INSERT INTO EnrolledIn(departmentName, courseNumber, sectionId, studentId)
VALUES
('Computer Science', 101, 1, 1001),
('Computer Science', 101, 1, 1002),
('Computer Science', 101, 1, 1012),
('Computer Science', 363, 1, 1001),
('Computer Science', 363, 1, 1002),
('Computer Science', 363, 1, 1012),
('Mathematics', 101, 1, 1001),
('Mathematics', 101, 1, 1003),
('Mathematics', 101, 1, 1006),
('Biology', 101, 1, 1004),
('Biology', 101, 1, 1005),
('Chemistry', 101, 1, 1005),
('Chemistry', 101, 1, 1004),
('Physics', 101, 1, 1006),
('Physics', 101, 1, 1003),
('English', 101, 1, 1007),
('English', 101, 1, 1008),
('History', 101, 1, 1008),
('History', 101, 1, 1011),
('Economics', 101, 1, 1009),
('Economics', 101, 1, 1002),
('Psychology', 101, 1, 1010),
('Psychology', 101, 1, 1004),
('Art', 101, 1, 1011),
('Art', 101, 1, 1010);


INSERT INTO HasA(studentId, instructorId)
VALUES
(1001, 201),
(1002, 201),
(1003, 202),
(1004, 203),
(1005, 204),
(1006, 205),
(1007, 206),
(1008, 207),
(1009, 208),
(1010, 209),
(1011, 210),
(1012, 201);