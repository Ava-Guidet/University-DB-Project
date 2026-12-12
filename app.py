# Flask API for the UniversityRecords application

import os
from decimal import Decimal

from flask import Flask, jsonify, render_template, request
from mysql.connector import Error

from db import execute_query, execute_transaction, execute_update

# Load named SQL statements from database/queries.sql
def load_queries():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "database", "queries.sql")
    queries = {}
    name = None
    lines = []
    with open(path, encoding="utf-8") as query_file:
        for raw_line in query_file:
            stripped = raw_line.strip()
            if not stripped or (stripped.startswith("--") and not stripped.startswith("-- name:")):
                continue
            if stripped.startswith("-- name:"):
                if lines:
                    raise ValueError(f"Query {name} was not finished")
                name = stripped.split(":", 1)[1].strip()
                continue
            if name is None:
                raise ValueError("SQL statement is missing a name")
            lines.append(stripped)
            if stripped.endswith(";"):
                statement = "\n".join(lines)[:-1].strip()
                if not statement or name in queries:
                    raise ValueError(f"Invalid query {name}")
                queries[name] = statement
                name = None
                lines = []
    if name is not None or lines:
        raise ValueError("SQL file ended inside a query")
    return queries

QUERIES = load_queries()

# Return one named statement from database/queries.sql
def sql(name):
    statement = QUERIES.get(name)
    if statement is None:
        raise KeyError(name)
    return statement

app = Flask(__name__)

# Convert a MySQL value into a JSON-friendly Python type
def serialize_value(value):
    if isinstance(value, Decimal):
        return float(value)
    return value

# Serialize one database row into a JSON-friendly dictionary
def serialize_row(row):
    if row is None:
        return None
    return {key: serialize_value(value) for key, value in row.items()}

# Serialize a list of database rows
def serialize_rows(rows):
    return [serialize_row(row) for row in rows]

# Build a JSON error response
def error_response(message, status_code):
    return jsonify({"error": message}), status_code

# Read the JSON object from the current request
def get_json_body():
    if not request.is_json:
        return None
    return request.get_json(silent=True)

# Extract the MySQL error number from a connector exception
def mysql_errno(error):
    cause = getattr(error, "__cause__", None)
    if cause is not None and getattr(cause, "errno", None) is not None:
        return cause.errno
    return getattr(error, "errno", None)

# Map a MySQL error to an HTTP JSON response
def handle_db_error(error):
    errno = mysql_errno(error)
    if errno == 1062:
        return error_response("Duplicate entry conflicts with an existing record.", 409)
    if errno in (1451, 1452):
        return error_response(
            "Operation conflicts with foreign key constraints.",
            409,
        )
    return error_response("A database error occurred.", 500)

# Check that a request body contains every required field
def require_fields(data, fields):
    missing = [field for field in fields if field not in data or data[field] is None]
    if missing:
        return error_response(
            f"Missing required field(s): {', '.join(missing)}",
            400,
        )
    return None

# Read a JSON object that contains every named field
def body_fields(fields):
    data = get_json_body()
    if data is None:
        return None, error_response("Request body must be valid JSON.", 400)
    missing = require_fields(data, fields)
    if missing:
        return None, missing
    return data, None

# Read a non-empty string field from a request body
def required_text(data, field):
    value = data.get(field)
    if not isinstance(value, str) or not value.strip():
        return None, error_response(f"{field} is required.", 400)
    return value.strip(), None

# Parse a request value as an integer
def parse_int(value, field_name):
    try:
        return int(value), None
    except (TypeError, ValueError):
        return None, error_response(f"{field_name} must be an integer.", 400)

# Parse a request value as a floating-point number
def parse_float(value, field_name):
    try:
        return float(value), None
    except (TypeError, ValueError):
        return None, error_response(f"{field_name} must be a number.", 400)

# Check that a GPA falls between 0.00 and 4.00 inclusive
def validate_gpa(gpa):
    if gpa < 0.0 or gpa > 4.0:
        return error_response("GPA must be between 0.00 and 4.00.", 400)
    return None

# Check that a course credit value is a positive integer
def validate_credits(credits):
    if credits <= 0:
        return error_response("Credits must be a positive integer.", 400)
    return None

# Render the main frontend page
@app.route("/")
def index():
    return render_template("index.html")

# Render the students page
@app.route("/students")
def students_page():
    return render_template("students.html")

# Render the courses page
@app.route("/courses")
def courses_page():
    return render_template("courses.html")

# Render the instructors page
@app.route("/instructors")
def instructors_page():
    return render_template("instructors.html")

# Render the departments page
@app.route("/departments")
def departments_page():
    return render_template("departments.html")

# Retrieve every student, ordered by id
@app.route("/api/students", methods=["GET"])
def get_students():
    try:
        rows = execute_query(sql("students.list"))
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve one student by id
@app.route("/api/students/<int:student_id>", methods=["GET"])
def get_student(student_id):
    try:
        rows = execute_query(
            sql("students.one"),
            (student_id,),
        )
        if not rows:
            return error_response("Student not found.", 404)
        return jsonify(serialize_row(rows[0])), 200
    except Error as error:
        return handle_db_error(error)

# Add a new student
@app.route("/api/students", methods=["POST"])
def create_student():
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(data, ["id", "name", "address", "gpa"])
    if missing:
        return missing

    student_id, err = parse_int(data["id"], "id")
    if err:
        return err
    gpa, err = parse_float(data["gpa"], "gpa")
    if err:
        return err
    gpa_err = validate_gpa(gpa)
    if gpa_err:
        return gpa_err

    try:
        execute_update(
            sql("students.insert"),
            (student_id, data["name"], data["address"], gpa),
        )
        return jsonify(
            {
                "id": student_id,
                "name": data["name"],
                "address": data["address"],
                "gpa": gpa,
            }
        ), 201
    except Error as error:
        return handle_db_error(error)

# Update an existing student's name, address, and GPA
@app.route("/api/students/<int:student_id>", methods=["PUT"])
def update_student(student_id):
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(data, ["name", "address", "gpa"])
    if missing:
        return missing

    gpa, err = parse_float(data["gpa"], "gpa")
    if err:
        return err
    gpa_err = validate_gpa(gpa)
    if gpa_err:
        return gpa_err

    try:
        existing = execute_query(sql("students.exists"), (student_id,))
        if not existing:
            return error_response("Student not found.", 404)

        execute_update(
            sql("students.update"),
            (data["name"], data["address"], gpa, student_id),
        )
        return jsonify(
            {
                "id": student_id,
                "name": data["name"],
                "address": data["address"],
                "gpa": gpa,
            }
        ), 200
    except Error as error:
        return handle_db_error(error)

# Delete a student when no foreign key still references them
@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def delete_student(student_id):
    try:
        existing = execute_query(sql("students.exists"), (student_id,))
        if not existing:
            return error_response("Student not found.", 404)

        execute_update(sql("students.delete"), (student_id,))
        return jsonify({"message": "Student deleted."}), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve every department, ordered by name
@app.route("/api/departments", methods=["GET"])
def get_departments():
    try:
        rows = execute_query(
            sql("departments.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve one department by name
@app.route("/api/departments/<path:name>", methods=["GET"])
def get_department(name):
    try:
        rows = execute_query(
            sql("departments.one"),
            (name,),
        )
        if not rows:
            return error_response("Department not found.", 404)
        return jsonify(serialize_row(rows[0])), 200
    except Error as error:
        return handle_db_error(error)

# Add a new department
@app.route("/api/departments", methods=["POST"])
def create_department():
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(data, ["name", "location", "chair"])
    if missing:
        return missing

    try:
        execute_update(
            sql("departments.insert"),
            (data["name"], data["location"], data["chair"]),
        )
        return jsonify(
            {
                "name": data["name"],
                "location": data["location"],
                "chair": data["chair"],
            }
        ), 201
    except Error as error:
        return handle_db_error(error)

# Update a department's location and chair
@app.route("/api/departments/<path:name>", methods=["PUT"])
def update_department(name):
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(data, ["location", "chair"])
    if missing:
        return missing

    try:
        existing = execute_query(
            sql("departments.exists"),
            (name,),
        )
        if not existing:
            return error_response("Department not found.", 404)

        execute_update(
            sql("departments.update"),
            (data["location"], data["chair"], name),
        )
        return jsonify(
            {
                "name": name,
                "location": data["location"],
                "chair": data["chair"],
            }
        ), 200
    except Error as error:
        return handle_db_error(error)

# Delete a department when nothing else still references it
@app.route("/api/departments/<path:name>", methods=["DELETE"])
def delete_department(name):
    try:
        existing = execute_query(
            sql("departments.exists"),
            (name,),
        )
        if not existing:
            return error_response("Department not found.", 404)

        execute_update(sql("departments.delete"), (name,))
        return jsonify({"message": "Department deleted."}), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve courses, optionally limited to one department
@app.route("/api/courses", methods=["GET"])
def get_courses():
    department_name = request.args.get("department")
    try:
        if department_name:
            rows = execute_query(
                sql("courses.by_department"),
                (department_name,),
            )
        else:
            rows = execute_query(
                sql("courses.list")
            )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve one course by its composite primary key
@app.route("/api/courses/<path:department_name>/<int:number>", methods=["GET"])
def get_course(department_name, number):
    try:
        rows = execute_query(
            sql("courses.one"),
            (department_name, number),
        )
        if not rows:
            return error_response("Course not found.", 404)
        return jsonify(serialize_row(rows[0])), 200
    except Error as error:
        return handle_db_error(error)

# Add a new course
@app.route("/api/courses", methods=["POST"])
def create_course():
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(
        data,
        ["departmentName", "number", "title", "credits", "description"],
    )
    if missing:
        return missing

    number, err = parse_int(data["number"], "number")
    if err:
        return err
    credits, err = parse_int(data["credits"], "credits")
    if err:
        return err
    credits_err = validate_credits(credits)
    if credits_err:
        return credits_err

    try:
        execute_update(
            sql("courses.insert"),
            (
                data["departmentName"],
                number,
                data["title"],
                credits,
                data["description"],
            ),
        )
        return jsonify(
            {
                "departmentName": data["departmentName"],
                "number": number,
                "title": data["title"],
                "credits": credits,
                "description": data["description"],
            }
        ), 201
    except Error as error:
        return handle_db_error(error)

# Update a course's title, credits, and description
@app.route("/api/courses/<path:department_name>/<int:number>", methods=["PUT"])
def update_course(department_name, number):
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(data, ["title", "credits", "description"])
    if missing:
        return missing

    credits, err = parse_int(data["credits"], "credits")
    if err:
        return err
    credits_err = validate_credits(credits)
    if credits_err:
        return credits_err

    try:
        existing = execute_query(
            sql("courses.exists"),
            (department_name, number),
        )
        if not existing:
            return error_response("Course not found.", 404)

        execute_update(
            sql("courses.update"),
            (data["title"], credits, data["description"], department_name, number),
        )
        return jsonify(
            {
                "departmentName": department_name,
                "number": number,
                "title": data["title"],
                "credits": credits,
                "description": data["description"],
            }
        ), 200
    except Error as error:
        return handle_db_error(error)

# Delete a course when no foreign key still references it
@app.route("/api/courses/<path:department_name>/<int:number>", methods=["DELETE"])
def delete_course(department_name, number):
    try:
        existing = execute_query(
            sql("courses.exists"),
            (department_name, number),
        )
        if not existing:
            return error_response("Course not found.", 404)

        execute_update(
            sql("courses.delete"),
            (department_name, number),
        )
        return jsonify({"message": "Course deleted."}), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve every instructor, ordered by id
@app.route("/api/instructors", methods=["GET"])
def get_instructors():
    try:
        rows = execute_query(
            sql("instructors.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve one instructor by id
@app.route("/api/instructors/<int:instructor_id>", methods=["GET"])
def get_instructor(instructor_id):
    try:
        rows = execute_query(
            sql("instructors.one"),
            (instructor_id,),
        )
        if not rows:
            return error_response("Instructor not found.", 404)
        return jsonify(serialize_row(rows[0])), 200
    except Error as error:
        return handle_db_error(error)

# Add a new instructor
@app.route("/api/instructors", methods=["POST"])
def create_instructor():
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(data, ["id", "name", "address", "email"])
    if missing:
        return missing

    instructor_id, err = parse_int(data["id"], "id")
    if err:
        return err

    try:
        execute_update(
            sql("instructors.insert"),
            (instructor_id, data["name"], data["address"], data["email"]),
        )
        return jsonify(
            {
                "id": instructor_id,
                "name": data["name"],
                "address": data["address"],
                "email": data["email"],
            }
        ), 201
    except Error as error:
        return handle_db_error(error)

# Update an existing instructor's name, address, and email
@app.route("/api/instructors/<int:instructor_id>", methods=["PUT"])
def update_instructor(instructor_id):
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(data, ["name", "address", "email"])
    if missing:
        return missing

    try:
        existing = execute_query(
            sql("instructors.exists"),
            (instructor_id,),
        )
        if not existing:
            return error_response("Instructor not found.", 404)

        execute_update(
            sql("instructors.update"),
            (data["name"], data["address"], data["email"], instructor_id),
        )
        return jsonify(
            {
                "id": instructor_id,
                "name": data["name"],
                "address": data["address"],
                "email": data["email"],
            }
        ), 200
    except Error as error:
        return handle_db_error(error)

# Delete an instructor when no foreign key still references them
@app.route("/api/instructors/<int:instructor_id>", methods=["DELETE"])
def delete_instructor(instructor_id):
    try:
        existing = execute_query(
            sql("instructors.exists"),
            (instructor_id,),
        )
        if not existing:
            return error_response("Instructor not found.", 404)

        execute_update(sql("instructors.delete"), (instructor_id,))
        return jsonify({"message": "Instructor deleted."}), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve every course section
@app.route("/api/sections", methods=["GET"])
def get_sections():
    try:
        rows = execute_query(
            sql("sections.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Add a course section
@app.route("/api/sections", methods=["POST"])
def create_section():
    data, error = body_fields(["departmentName", "courseNumber", "id", "semester", "year"])
    if error:
        return error
    department_name, error = required_text(data, "departmentName")
    if error:
        return error
    semester, error = required_text(data, "semester")
    if error:
        return error
    course_number, error = parse_int(data["courseNumber"], "courseNumber")
    if error:
        return error
    section_id, error = parse_int(data["id"], "id")
    if error:
        return error
    year, error = parse_int(data["year"], "year")
    if error:
        return error
    try:
        execute_update(
            sql("sections.insert"),
            (department_name, course_number, section_id, semester, year),
        )
        return jsonify(
            {
                "departmentName": department_name,
                "courseNumber": course_number,
                "id": section_id,
                "semester": semester,
                "year": year,
            }
        ), 201
    except Error as error:
        return handle_db_error(error)

# Update a section's semester and year
@app.route("/api/sections/<path:department_name>/<int:course_number>/<int:section_id>", methods=["PUT"])
def update_section(department_name, course_number, section_id):
    data, error = body_fields(["semester", "year"])
    if error:
        return error
    semester, error = required_text(data, "semester")
    if error:
        return error
    year, error = parse_int(data["year"], "year")
    if error:
        return error
    try:
        existing = execute_query(
            sql("sections.exists"),
            (department_name, course_number, section_id),
        )
        if not existing:
            return error_response("Section not found.", 404)
        execute_update(
            sql("sections.update"),
            (semester, year, department_name, course_number, section_id),
        )
        return jsonify(
            {
                "departmentName": department_name,
                "courseNumber": course_number,
                "id": section_id,
                "semester": semester,
                "year": year,
            }
        ), 200
    except Error as error:
        return handle_db_error(error)

# Delete a section when nothing else still references it
@app.route("/api/sections/<path:department_name>/<int:course_number>/<int:section_id>", methods=["DELETE"])
def delete_section(department_name, course_number, section_id):
    try:
        existing = execute_query(
            sql("sections.exists"),
            (department_name, course_number, section_id),
        )
        if not existing:
            return error_response("Section not found.", 404)
        key = (department_name, course_number, section_id)
        execute_transaction(
            [
                (
                    sql("sections.delete_enrollments"),
                    key,
                ),
                (
                    sql("sections.delete_teaching"),
                    key,
                ),
                (
                    sql("sections.delete"),
                    key,
                ),
            ]
        )
        return jsonify({"message": "Section deleted."}), 200
    except Error as error:
        return handle_db_error(error)

# Retrieve the sections offered for one course
@app.route(
    "/api/courses/<path:department_name>/<int:course_number>/sections",
    methods=["GET"],
)
def get_sections_for_course(department_name, course_number):
    try:
        rows = execute_query(
            sql("sections.for_course"),
            (department_name, course_number),
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# List the students enrolled in one section
@app.route(
    "/api/sections/<path:department_name>/<int:course_number>/<int:section_id>/students",
    methods=["GET"],
)
def get_students_in_section(department_name, course_number, section_id):
    try:
        rows = execute_query(
            sql("sections.students"),
            (department_name, course_number, section_id),
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Enroll a student in a section
@app.route("/api/enrollments", methods=["POST"])
def enroll_student():
    data = get_json_body()
    if data is None:
        return error_response("Request body must be valid JSON.", 400)

    missing = require_fields(
        data,
        ["departmentName", "courseNumber", "sectionId", "studentId"],
    )
    if missing:
        return missing

    course_number, err = parse_int(data["courseNumber"], "courseNumber")
    if err:
        return err
    section_id, err = parse_int(data["sectionId"], "sectionId")
    if err:
        return err
    student_id, err = parse_int(data["studentId"], "studentId")
    if err:
        return err

    try:
        execute_update(
            sql("enrollments.insert"),
            (data["departmentName"], course_number, section_id, student_id),
        )
        return jsonify(
            {
                "departmentName": data["departmentName"],
                "courseNumber": course_number,
                "sectionId": section_id,
                "studentId": student_id,
            }
        ), 201
    except Error as error:
        return handle_db_error(error)

# Remove a student from a section
@app.route(
    "/api/enrollments/<path:department_name>/<int:course_number>/<int:section_id>/<int:student_id>",
    methods=["DELETE"],
)
def unenroll_student(department_name, course_number, section_id, student_id):
    try:
        existing = execute_query(
            sql("enrollments.exists"),
            (department_name, course_number, section_id, student_id),
        )
        if not existing:
            return error_response("Enrollment not found.", 404)

        execute_update(
            sql("enrollments.delete"),
            (department_name, course_number, section_id, student_id),
        )
        return jsonify({"message": "Enrollment removed."}), 200
    except Error as error:
        return handle_db_error(error)

# List students whose GPA is above a minimum
@app.route("/api/reports/students/gpa-above", methods=["GET"])
def report_students_gpa_above():
    min_gpa_raw = request.args.get("min", "3.5")
    min_gpa, err = parse_float(min_gpa_raw, "min")
    if err:
        return err
    gpa_err = validate_gpa(min_gpa)
    if gpa_err:
        return gpa_err

    try:
        rows = execute_query(
            sql("reports.gpa_above"),
            (min_gpa,),
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# List each student together with their major
@app.route("/api/reports/students/majors", methods=["GET"])
def report_students_majors():
    try:
        rows = execute_query(
            sql("reports.majors")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# List each student together with their minor
@app.route("/api/reports/students/minors", methods=["GET"])
def report_students_minors():
    try:
        rows = execute_query(
            sql("reports.minors")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# List courses together with the instructors who teach them
@app.route("/api/reports/courses/instructors", methods=["GET"])
def report_courses_instructors():
    try:
        rows = execute_query(
            sql("reports.course_instructors")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# List the distinct students enrolled in a course by title
@app.route("/api/reports/courses/<path:title>/students", methods=["GET"])
def report_students_in_course(title):
    try:
        rows = execute_query(
            sql("reports.course_students"),
            (title,),
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Count how many students are in each major
@app.route("/api/reports/majors/counts", methods=["GET"])
def report_major_counts():
    try:
        rows = execute_query(
            sql("reports.major_counts")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Compute the average GPA across all students
@app.route("/api/reports/gpa/average", methods=["GET"])
def report_average_gpa():
    try:
        rows = execute_query(sql("reports.average_gpa"))
        return jsonify(serialize_row(rows[0])), 200
    except Error as error:
        return handle_db_error(error)

# Compute the average student GPA for each major
@app.route("/api/reports/majors/average-gpa", methods=["GET"])
def report_average_gpa_by_major():
    try:
        rows = execute_query(
            sql("reports.average_gpa_by_major")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Count how many students are enrolled in each section
@app.route("/api/reports/sections/enrollment-counts", methods=["GET"])
def report_section_enrollment_counts():
    try:
        rows = execute_query(
            sql("reports.enrollment_counts")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# List students together with their academic advisors
@app.route("/api/reports/students/advisors", methods=["GET"])
def report_students_advisors():
    try:
        rows = execute_query(
            sql("reports.advisors")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# List every enrollment with the student and section it connects
@app.route("/api/enrollments", methods=["GET"])
def get_enrollments():
    try:
        rows = execute_query(
            sql("enrollments.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# List every declared major
@app.route("/api/majors", methods=["GET"])
def get_majors():
    try:
        rows = execute_query(
            sql("majors.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Declare a major for a student
@app.route("/api/majors", methods=["POST"])
def create_major():
    data, error = body_fields(["studentId", "departmentName"])
    if error:
        return error
    department_name, error = required_text(data, "departmentName")
    if error:
        return error
    student_id, error = parse_int(data["studentId"], "studentId")
    if error:
        return error
    try:
        execute_update(
            sql("majors.insert"),
            (student_id, department_name),
        )
        return jsonify({"studentId": student_id, "departmentName": department_name}), 201
    except Error as error:
        return handle_db_error(error)

# Remove one declared major
@app.route("/api/majors/<int:student_id>/<path:department_name>", methods=["DELETE"])
def delete_major(student_id, department_name):
    try:
        existing = execute_query(
            sql("majors.exists"),
            (student_id, department_name),
        )
        if not existing:
            return error_response("Major not found.", 404)
        execute_update(
            sql("majors.delete"),
            (student_id, department_name),
        )
        return jsonify({"message": "Major removed."}), 200
    except Error as error:
        return handle_db_error(error)

# List every declared minor
@app.route("/api/minors", methods=["GET"])
def get_minors():
    try:
        rows = execute_query(
            sql("minors.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Declare a minor for a student
@app.route("/api/minors", methods=["POST"])
def create_minor():
    data, error = body_fields(["studentId", "departmentName"])
    if error:
        return error
    department_name, error = required_text(data, "departmentName")
    if error:
        return error
    student_id, error = parse_int(data["studentId"], "studentId")
    if error:
        return error
    try:
        execute_update(
            sql("minors.insert"),
            (student_id, department_name),
        )
        return jsonify({"studentId": student_id, "departmentName": department_name}), 201
    except Error as error:
        return handle_db_error(error)

# Remove one declared minor
@app.route("/api/minors/<int:student_id>/<path:department_name>", methods=["DELETE"])
def delete_minor(student_id, department_name):
    try:
        existing = execute_query(
            sql("minors.exists"),
            (student_id, department_name),
        )
        if not existing:
            return error_response("Minor not found.", 404)
        execute_update(
            sql("minors.delete"),
            (student_id, department_name),
        )
        return jsonify({"message": "Minor removed."}), 200
    except Error as error:
        return handle_db_error(error)

# List every advisor assignment
@app.route("/api/advisors", methods=["GET"])
def get_advisors():
    try:
        rows = execute_query(
            sql("advisors.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Assign an advisor to a student
@app.route("/api/advisors", methods=["POST"])
def create_advisor():
    data, error = body_fields(["studentId", "instructorId"])
    if error:
        return error
    student_id, error = parse_int(data["studentId"], "studentId")
    if error:
        return error
    instructor_id, error = parse_int(data["instructorId"], "instructorId")
    if error:
        return error
    try:
        execute_update(
            sql("advisors.insert"),
            (student_id, instructor_id),
        )
        return jsonify({"studentId": student_id, "instructorId": instructor_id}), 201
    except Error as error:
        return handle_db_error(error)

# Remove one advisor assignment
@app.route("/api/advisors/<int:student_id>/<int:instructor_id>", methods=["DELETE"])
def delete_advisor(student_id, instructor_id):
    try:
        existing = execute_query(
            sql("advisors.exists"),
            (student_id, instructor_id),
        )
        if not existing:
            return error_response("Advisor assignment not found.", 404)
        execute_update(
            sql("advisors.delete"),
            (student_id, instructor_id),
        )
        return jsonify({"message": "Advisor assignment removed."}), 200
    except Error as error:
        return handle_db_error(error)

# List the instructor assigned to each section
@app.route("/api/teaching", methods=["GET"])
def get_teaching():
    try:
        rows = execute_query(
            sql("teaching.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Assign an instructor to teach a section
@app.route("/api/teaching", methods=["POST"])
def create_teaching():
    data, error = body_fields(["departmentName", "courseNumber", "sectionId", "instructorId"])
    if error:
        return error
    department_name, error = required_text(data, "departmentName")
    if error:
        return error
    course_number, error = parse_int(data["courseNumber"], "courseNumber")
    if error:
        return error
    section_id, error = parse_int(data["sectionId"], "sectionId")
    if error:
        return error
    instructor_id, error = parse_int(data["instructorId"], "instructorId")
    if error:
        return error
    try:
        execute_update(
            sql("teaching.insert"),
            (department_name, course_number, section_id, instructor_id),
        )
        return jsonify(
            {
                "departmentName": department_name,
                "courseNumber": course_number,
                "sectionId": section_id,
                "instructorId": instructor_id,
            }
        ), 201
    except Error as error:
        return handle_db_error(error)

# Change the instructor who teaches a section
@app.route("/api/teaching/<path:department_name>/<int:course_number>/<int:section_id>", methods=["PUT"])
def update_teaching(department_name, course_number, section_id):
    data, error = body_fields(["instructorId"])
    if error:
        return error
    instructor_id, error = parse_int(data["instructorId"], "instructorId")
    if error:
        return error
    try:
        existing = execute_query(
            sql("teaching.exists"),
            (department_name, course_number, section_id),
        )
        if not existing:
            return error_response("Teaching assignment not found.", 404)
        execute_update(
            sql("teaching.update"),
            (instructor_id, department_name, course_number, section_id),
        )
        return jsonify(
            {
                "departmentName": department_name,
                "courseNumber": course_number,
                "sectionId": section_id,
                "instructorId": instructor_id,
            }
        ), 200
    except Error as error:
        return handle_db_error(error)

# Remove the instructor assigned to a section
@app.route("/api/teaching/<path:department_name>/<int:course_number>/<int:section_id>", methods=["DELETE"])
def delete_teaching(department_name, course_number, section_id):
    try:
        existing = execute_query(
            sql("teaching.exists"),
            (department_name, course_number, section_id),
        )
        if not existing:
            return error_response("Teaching assignment not found.", 404)
        execute_update(
            sql("sections.delete_teaching"),
            (department_name, course_number, section_id),
        )
        return jsonify({"message": "Teaching assignment removed."}), 200
    except Error as error:
        return handle_db_error(error)

# List the department each instructor works in
@app.route("/api/assignments", methods=["GET"])
def get_assignments():
    try:
        rows = execute_query(
            sql("assignments.list")
        )
        return jsonify(serialize_rows(rows)), 200
    except Error as error:
        return handle_db_error(error)

# Assign an instructor to a department
@app.route("/api/assignments", methods=["POST"])
def create_assignment():
    data, error = body_fields(["instructorId", "departmentName"])
    if error:
        return error
    department_name, error = required_text(data, "departmentName")
    if error:
        return error
    instructor_id, error = parse_int(data["instructorId"], "instructorId")
    if error:
        return error
    try:
        execute_update(
            sql("assignments.insert"),
            (instructor_id, department_name),
        )
        return jsonify(
            {"instructorId": instructor_id, "departmentName": department_name}
        ), 201
    except Error as error:
        return handle_db_error(error)

# Move an instructor to a different department
@app.route("/api/assignments/<int:instructor_id>", methods=["PUT"])
def update_assignment(instructor_id):
    data, error = body_fields(["departmentName"])
    if error:
        return error
    department_name, error = required_text(data, "departmentName")
    if error:
        return error
    try:
        existing = execute_query(
            sql("assignments.exists"),
            (instructor_id,),
        )
        if not existing:
            return error_response("Assignment not found.", 404)
        execute_update(
            sql("assignments.update"),
            (department_name, instructor_id),
        )
        return jsonify(
            {"instructorId": instructor_id, "departmentName": department_name}
        ), 200
    except Error as error:
        return handle_db_error(error)

# Remove an instructor's department assignment
@app.route("/api/assignments/<int:instructor_id>", methods=["DELETE"])
def delete_assignment(instructor_id):
    try:
        existing = execute_query(
            sql("assignments.exists"),
            (instructor_id,),
        )
        if not existing:
            return error_response("Assignment not found.", 404)
        execute_update(
            sql("assignments.delete"),
            (instructor_id,),
        )
        return jsonify({"message": "Assignment removed."}), 200
    except Error as error:
        return handle_db_error(error)

# Read a list of department names from a request body
def name_list(data, field):
    values = data.get(field)
    if not isinstance(values, list):
        return None, error_response(f"{field} must be a list.", 400)
    names = []
    for value in values:
        if not isinstance(value, str) or not value.strip():
            return None, error_response(f"{field} must contain department names.", 400)
        name = value.strip()
        if name not in names:
            names.append(name)
    return names, None

# Read a list of integer ids from a request body
def id_list(data, field):
    values = data.get(field)
    if not isinstance(values, list):
        return None, error_response(f"{field} must be a list.", 400)
    ids = []
    for value in values:
        number, error = parse_int(value, field)
        if error:
            return None, error
        if number not in ids:
            ids.append(number)
    return ids, None

# Replace one student's majors, minors, and advisors together
@app.route("/api/students/<int:student_id>/connections", methods=["PUT"])
def update_student_connections(student_id):
    data, error = body_fields(["majors", "minors", "advisorIds"])
    if error:
        return error
    majors, error = name_list(data, "majors")
    if error:
        return error
    minors, error = name_list(data, "minors")
    if error:
        return error
    advisor_ids, error = id_list(data, "advisorIds")
    if error:
        return error
    try:
        existing = execute_query(sql("students.exists"), (student_id,))
        if not existing:
            return error_response("Student not found.", 404)
        statements = [
            (sql("majors.delete_for_student"), (student_id,)),
            (sql("minors.delete_for_student"), (student_id,)),
            (sql("advisors.delete_for_student"), (student_id,)),
        ]
        statements.extend(
            (sql("majors.insert"), (student_id, name))
            for name in majors
        )
        statements.extend(
            (sql("minors.insert"), (student_id, name))
            for name in minors
        )
        statements.extend(
            (sql("advisors.insert"), (student_id, instructor_id))
            for instructor_id in advisor_ids
        )
        execute_transaction(statements)
        return jsonify(
            {
                "studentId": student_id,
                "majors": majors,
                "minors": minors,
                "advisorIds": advisor_ids,
            }
        ), 200
    except Error as error:
        return handle_db_error(error)

# Set or clear the one department an instructor works in
@app.route("/api/instructors/<int:instructor_id>/department", methods=["PUT"])
def update_instructor_department(instructor_id):
    data, error = body_fields(["departmentName"])
    if error:
        return error
    raw_name = data.get("departmentName")
    if not isinstance(raw_name, str):
        return error_response("departmentName is required.", 400)
    department_name = raw_name.strip()
    try:
        instructor = execute_query(
            sql("instructors.exists"),
            (instructor_id,),
        )
        if not instructor:
            return error_response("Instructor not found.", 404)
        existing = execute_query(
            sql("assignments.exists"),
            (instructor_id,),
        )
        if not department_name:
            if existing:
                execute_update(
                    sql("assignments.delete"),
                    (instructor_id,),
                )
            return jsonify({"instructorId": instructor_id, "departmentName": None}), 200
        if existing:
            execute_update(
                sql("assignments.update"),
                (department_name, instructor_id),
            )
        else:
            execute_update(
                sql("assignments.insert"),
                (instructor_id, department_name),
            )
        return jsonify(
            {"instructorId": instructor_id, "departmentName": department_name}
        ), 200
    except Error as error:
        return handle_db_error(error)


if __name__ == "__main__":
    app.run(debug=True, reloader_type="stat")