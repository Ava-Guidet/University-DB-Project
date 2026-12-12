# Database helpers for the UniversityRecords Flask application

import sys
import mysql.connector
from mysql.connector import Error

# Create and return a MySQL connection
def get_connection():
    password = sys.argv[1] if len(sys.argv) > 1 else ""
    return mysql.connector.connect(
        host="localhost",
        port=3306,
        user="root",
        password=password,
        database="UniversityRecords",
    )

# Safely close an open MySQL connection
def close_connection(connection):
    if connection is not None and connection.is_connected():
        connection.close()

# Run a SELECT query and return rows as a list of dictionaries
def execute_query(query, params=None):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(query, params or ())
        return cursor.fetchall()
    except Error as error:
        raise Error(f"Query failed: {error}") from error
    finally:
        if cursor is not None:
            cursor.close()
        close_connection(connection)

# Run an INSERT, UPDATE, or DELETE and return the number of affected rows
def execute_update(query, params=None):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor()
        cursor.execute(query, params or ())
        connection.commit()
        return cursor.rowcount
    except Error as error:
        if connection is not None:
            connection.rollback()
        raise Error(f"Update failed: {error}") from error
    finally:
        if cursor is not None:
            cursor.close()
        close_connection(connection)

# Run several writes on one connection and commit them together
def execute_transaction(statements):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor()
        for query, params in statements:
            cursor.execute(query, params or ())
        connection.commit()
    except Error as error:
        if connection is not None:
            connection.rollback()
        raise Error(f"Update failed: {error}") from error
    finally:
        if cursor is not None:
            cursor.close()
        close_connection(connection)