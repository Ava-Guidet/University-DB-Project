-- Students

-- List every student
-- name: students.list
SELECT id, name, address, gpa
FROM Student
ORDER BY id;

-- Retrieve one student
-- name: students.one
SELECT id, name, address, gpa
FROM Student
WHERE id = %s;

-- Add a student
-- name: students.insert
INSERT INTO Student (id, name, address, gpa)
VALUES (%s, %s, %s, %s);

-- Find a student id
-- name: students.exists
SELECT id
FROM Student
WHERE id = %s;

-- Update a student
-- name: students.update
UPDATE Student
SET name = %s, address = %s, gpa = %s
WHERE id = %s;

-- Delete a student
-- name: students.delete
DELETE FROM Student
WHERE id = %s;


-- Departments

-- List every department
-- name: departments.list
SELECT name, location, chair
FROM Department
ORDER BY name;

-- Retrieve one department
-- name: departments.one
SELECT name, location, chair
FROM Department
WHERE name = %s;

-- Add a department
-- name: departments.insert
INSERT INTO Department (name, location, chair)
VALUES (%s, %s, %s);

-- Find a department name
-- name: departments.exists
SELECT name
FROM Department
WHERE name = %s;

-- Update a department
-- name: departments.update
UPDATE Department
SET location = %s, chair = %s
WHERE name = %s;

-- Delete a department
-- name: departments.delete
DELETE FROM Department
WHERE name = %s;


-- Courses

-- List courses in one department
-- name: courses.by_department
SELECT departmentName, number, title, credits, description
FROM Course
WHERE departmentName = %s
ORDER BY number;

-- List every course
-- name: courses.list
SELECT departmentName, number, title, credits, description
FROM Course
ORDER BY departmentName, number;

-- Retrieve one course
-- name: courses.one
SELECT departmentName, number, title, credits, description
FROM Course
WHERE departmentName = %s
    AND number = %s;

-- Add a course
-- name: courses.insert
INSERT INTO Course (departmentName, number, title, credits, description)
VALUES (%s, %s, %s, %s, %s);

-- Find a course
-- name: courses.exists
SELECT departmentName
FROM Course
WHERE departmentName = %s
    AND number = %s;

-- Update a course
-- name: courses.update
UPDATE Course
SET title = %s, credits = %s, description = %s
WHERE departmentName = %s
    AND number = %s;

-- Delete a course
-- name: courses.delete
DELETE FROM Course
WHERE departmentName = %s
    AND number = %s;


-- Instructors

-- List every instructor
-- name: instructors.list
SELECT id, name, address, email
FROM Instructor
ORDER BY id;

-- Retrieve one instructor
-- name: instructors.one
SELECT id, name, address, email
FROM Instructor
WHERE id = %s;

-- Add an instructor
-- name: instructors.insert
INSERT INTO Instructor (id, name, address, email)
VALUES (%s, %s, %s, %s);

-- Find an instructor id
-- name: instructors.exists
SELECT id
FROM Instructor
WHERE id = %s;

-- Update an instructor
-- name: instructors.update
UPDATE Instructor
SET name = %s, address = %s, email = %s
WHERE id = %s;

-- Delete an instructor
-- name: instructors.delete
DELETE FROM Instructor
WHERE id = %s;


-- Sections

-- List every section
-- name: sections.list
SELECT Section.departmentName, Section.courseNumber, Section.id, Course.title AS courseTitle, Section.semester, Section.year
FROM Section JOIN Course ON Course.departmentName = Section.departmentName AND Course.number = Section.courseNumber
ORDER BY Section.year DESC, Section.semester, Section.departmentName, Section.courseNumber, Section.id;

-- Add a section
-- name: sections.insert
INSERT INTO Section (departmentName, courseNumber, id, semester, year)
VALUES (%s, %s, %s, %s, %s);

-- Find a section
-- name: sections.exists
SELECT id
FROM Section
WHERE departmentName = %s
    AND courseNumber = %s
    AND id = %s;

-- Update a section
-- name: sections.update
UPDATE Section
SET semester = %s, year = %s
WHERE departmentName = %s
    AND courseNumber = %s
    AND id = %s;

-- Delete enrollments for a section
-- name: sections.delete_enrollments
DELETE FROM EnrolledIn
WHERE departmentName = %s
    AND courseNumber = %s
    AND sectionId = %s;

-- Delete the teaching assignment for a section
-- name: sections.delete_teaching
DELETE FROM TeachesA
WHERE departmentName = %s
    AND courseNumber = %s
    AND sectionId = %s;

-- Delete a section
-- name: sections.delete
DELETE FROM Section
WHERE departmentName = %s
    AND courseNumber = %s
    AND id = %s;

-- List sections of one course
-- name: sections.for_course
SELECT departmentName, courseNumber, id, semester, year
FROM Section
WHERE departmentName = %s
    AND courseNumber = %s
ORDER BY year DESC, semester, id;

-- List students in one section
-- name: sections.students
SELECT Student.id, Student.name, Student.address, Student.gpa
FROM Student JOIN EnrolledIn ON Student.id = EnrolledIn.studentId
WHERE EnrolledIn.departmentName = %s
    AND EnrolledIn.courseNumber = %s
    AND EnrolledIn.sectionId = %s
ORDER BY Student.name;


-- Enrollments

-- Enroll a student in a section
-- name: enrollments.insert
INSERT INTO EnrolledIn (departmentName, courseNumber, sectionId, studentId)
VALUES (%s, %s, %s, %s);

-- Find an enrollment
-- name: enrollments.exists
SELECT studentId
FROM EnrolledIn
WHERE departmentName = %s
    AND courseNumber = %s
    AND sectionId = %s
    AND studentId = %s;

-- Remove an enrollment
-- name: enrollments.delete
DELETE FROM EnrolledIn
WHERE departmentName = %s
    AND courseNumber = %s
    AND sectionId = %s
    AND studentId = %s;

-- List every enrollment
-- name: enrollments.list
SELECT EnrolledIn.departmentName, EnrolledIn.courseNumber, EnrolledIn.sectionId, Course.title AS courseTitle, Section.semester, Section.year, EnrolledIn.studentId, Student.name AS studentName
FROM EnrolledIn JOIN Student ON Student.id = EnrolledIn.studentId JOIN Section ON Section.departmentName = EnrolledIn.departmentName AND Section.courseNumber = EnrolledIn.courseNumber AND Section.id = EnrolledIn.sectionId JOIN Course ON Course.departmentName = EnrolledIn.departmentName AND Course.number = EnrolledIn.courseNumber
ORDER BY Student.name, Course.title, Section.year, Section.semester;


-- Reports

-- List students with GPA above a value
-- name: reports.gpa_above
SELECT id, name, gpa
FROM Student
WHERE gpa > %s
ORDER BY gpa DESC;

-- List each student with a major
-- name: reports.majors
SELECT Student.name, MajorsIn.departmentName
FROM Student, MajorsIn
WHERE Student.id = MajorsIn.studentId
ORDER BY Student.name;

-- List each student with a minor
-- name: reports.minors
SELECT Student.name, MinorsIn.departmentName
FROM Student JOIN MinorsIn ON Student.id = MinorsIn.studentId
ORDER BY Student.name;

-- List courses and the instructors who teach them
-- name: reports.course_instructors
SELECT Course.title, Instructor.name AS instructor
FROM Course JOIN TeachesA ON Course.departmentName = TeachesA.departmentName AND Course.number = TeachesA.courseNumber JOIN Instructor ON TeachesA.instructorId = Instructor.id
ORDER BY Course.title, instructor;

-- List students enrolled in a course title
-- name: reports.course_students
SELECT DISTINCT Student.id, Student.name
FROM Student JOIN EnrolledIn ON Student.id = EnrolledIn.studentId JOIN Course ON EnrolledIn.departmentName = Course.departmentName AND EnrolledIn.courseNumber = Course.number
WHERE Course.title = %s
ORDER BY Student.name;

-- Count students in each major
-- name: reports.major_counts
SELECT departmentName, COUNT(*) AS totalStudents
FROM MajorsIn
GROUP BY departmentName
ORDER BY totalStudents DESC;

-- Compute the average GPA
-- name: reports.average_gpa
SELECT AVG(gpa) AS averageGPA
FROM Student;

-- Compute the average GPA for each major
-- name: reports.average_gpa_by_major
SELECT MajorsIn.departmentName, AVG(Student.gpa) AS averageGPA
FROM Student JOIN MajorsIn ON Student.id = MajorsIn.studentId
GROUP BY MajorsIn.departmentName
ORDER BY averageGPA DESC;

-- Count enrollment in each section
-- name: reports.enrollment_counts
SELECT departmentName, courseNumber, sectionId, COUNT(*) AS enrolledStudents
FROM EnrolledIn
GROUP BY departmentName, courseNumber, sectionId
ORDER BY enrolledStudents DESC;

-- List students and their advisors
-- name: reports.advisors
SELECT Student.name AS student, Instructor.name AS advisor
FROM Student JOIN HasA ON Student.id = HasA.studentId JOIN Instructor ON HasA.instructorId = Instructor.id
ORDER BY student;


-- Majors

-- List every major
-- name: majors.list
SELECT MajorsIn.studentId, Student.name AS studentName, MajorsIn.departmentName
FROM MajorsIn JOIN Student ON Student.id = MajorsIn.studentId
ORDER BY Student.name, MajorsIn.departmentName;

-- Declare a major
-- name: majors.insert
INSERT INTO MajorsIn (studentId, departmentName)
VALUES (%s, %s);

-- Find a declared major
-- name: majors.exists
SELECT studentId
FROM MajorsIn
WHERE studentId = %s
    AND departmentName = %s;

-- Remove one declared major
-- name: majors.delete
DELETE FROM MajorsIn
WHERE studentId = %s
    AND departmentName = %s;

-- Remove every major for a student
-- name: majors.delete_for_student
DELETE FROM MajorsIn
WHERE studentId = %s;


-- Minors

-- List every minor
-- name: minors.list
SELECT MinorsIn.studentId, Student.name AS studentName, MinorsIn.departmentName
FROM MinorsIn JOIN Student ON Student.id = MinorsIn.studentId
ORDER BY Student.name, MinorsIn.departmentName;

-- Declare a minor
-- name: minors.insert
INSERT INTO MinorsIn (studentId, departmentName)
VALUES (%s, %s);

-- Find a declared minor
-- name: minors.exists
SELECT studentId
FROM MinorsIn
WHERE studentId = %s
    AND departmentName = %s;

-- Remove one declared minor
-- name: minors.delete
DELETE FROM MinorsIn
WHERE studentId = %s
    AND departmentName = %s;

-- Remove every minor for a student
-- name: minors.delete_for_student
DELETE FROM MinorsIn
WHERE studentId = %s;


-- Advisors

-- List every advisor assignment
-- name: advisors.list
SELECT HasA.studentId, Student.name AS studentName, HasA.instructorId, Instructor.name AS instructorName
FROM HasA JOIN Student ON Student.id = HasA.studentId JOIN Instructor ON Instructor.id = HasA.instructorId
ORDER BY Student.name, Instructor.name;

-- Assign an advisor
-- name: advisors.insert
INSERT INTO HasA (studentId, instructorId)
VALUES (%s, %s);

-- Find an advisor assignment
-- name: advisors.exists
SELECT studentId
FROM HasA
WHERE studentId = %s
    AND instructorId = %s;

-- Remove one advisor assignment
-- name: advisors.delete
DELETE FROM HasA
WHERE studentId = %s
    AND instructorId = %s;

-- Remove every advisor for a student
-- name: advisors.delete_for_student
DELETE FROM HasA
WHERE studentId = %s;


-- Teaching

-- List every teaching assignment
-- name: teaching.list
SELECT TeachesA.departmentName, TeachesA.courseNumber, TeachesA.sectionId, Course.title AS courseTitle, Section.semester, Section.year, TeachesA.instructorId, Instructor.name AS instructorName
FROM TeachesA JOIN Section ON Section.departmentName = TeachesA.departmentName AND Section.courseNumber = TeachesA.courseNumber AND Section.id = TeachesA.sectionId JOIN Course ON Course.departmentName = TeachesA.departmentName AND Course.number = TeachesA.courseNumber JOIN Instructor ON Instructor.id = TeachesA.instructorId
ORDER BY Course.title, Section.year, Section.semester, Instructor.name;

-- Assign an instructor to a section
-- name: teaching.insert
INSERT INTO TeachesA (departmentName, courseNumber, sectionId, instructorId)
VALUES (%s, %s, %s, %s);

-- Find a teaching assignment
-- name: teaching.exists
SELECT instructorId
FROM TeachesA
WHERE departmentName = %s
    AND courseNumber = %s
    AND sectionId = %s;

-- Change a section's instructor
-- name: teaching.update
UPDATE TeachesA
SET instructorId = %s
WHERE departmentName = %s
    AND courseNumber = %s
    AND sectionId = %s;


-- Assignments

-- List every department affiliation
-- name: assignments.list
SELECT WorksIn.instructorId, Instructor.name AS instructorName, WorksIn.departmentName
FROM WorksIn JOIN Instructor ON Instructor.id = WorksIn.instructorId
ORDER BY Instructor.name;

-- Assign an instructor to a department
-- name: assignments.insert
INSERT INTO WorksIn (instructorId, departmentName)
VALUES (%s, %s);

-- Find a department affiliation
-- name: assignments.exists
SELECT instructorId
FROM WorksIn
WHERE instructorId = %s;

-- Change an instructor's department
-- name: assignments.update
UPDATE WorksIn
SET departmentName = %s
WHERE instructorId = %s;

-- Remove a department affiliation
-- name: assignments.delete
DELETE FROM WorksIn
WHERE instructorId = %s;