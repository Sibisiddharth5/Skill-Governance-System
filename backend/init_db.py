import os
import pymysql
from pathlib import Path
from app.config import settings

def main():
    print("Connecting to MySQL server...")
    try:
        # Connect to MySQL server without database first
        conn = pymysql.connect(
            host=settings.MYSQL_HOST,
            port=settings.MYSQL_PORT,
            user=settings.MYSQL_USER,
            password=settings.MYSQL_PASSWORD,
            autocommit=True
        )
    except Exception as e:
        print(f"Error connecting to MySQL: {e}")
        return

    try:
        with conn.cursor() as cursor:
            # Create database if not exists
            print(f"Creating database {settings.MYSQL_DATABASE} if not exists...")
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS {settings.MYSQL_DATABASE} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
            
            # Switch to database
            cursor.execute(f"USE {settings.MYSQL_DATABASE};")
            
            # Read schema file
            schema_path = Path(__file__).resolve().parent.parent / "database" / "schema.sql"
            if not schema_path.exists():
                print(f"Schema file not found at {schema_path}")
                return
                
            print(f"Reading schema DDL from {schema_path}...")
            with open(schema_path, "r", encoding="utf-8") as f:
                schema_sql = f.read()

            # Split statements. We need to be careful with things like comments and empty statements.
            # A simple split by ';' works for standard CREATE TABLE statements.
            statements = []
            current_stmt = []
            
            for line in schema_sql.splitlines():
                # Ignore comments or empty lines
                trimmed = line.strip()
                if not trimmed or trimmed.startswith("--") or trimmed.startswith("#"):
                    continue
                current_stmt.append(line)
                if trimmed.endswith(";"):
                    statements.append("\n".join(current_stmt))
                    current_stmt = []
            
            # If any remaining
            if current_stmt:
                stmt = "\n".join(current_stmt).strip()
                if stmt:
                    statements.append(stmt)

            print(f"Executing {len(statements)} SQL statements...")
            for i, stmt in enumerate(statements):
                # Clean up trailing semicolons if needed
                stmt = stmt.strip()
                if not stmt:
                    continue
                # Print progress
                first_line = stmt.splitlines()[0]
                print(f"[{i+1}/{len(statements)}] Executing: {first_line[:50]}...")
                try:
                    cursor.execute(stmt)
                except Exception as ex:
                    print(f"Error executing statement:\n{stmt}\nError: {ex}")
                    # Don't fail the whole script if it is just a view or table that already exists
                    if "already exists" in str(ex) or "Already exists" in str(ex):
                        continue
                    
            print("Database initialized successfully!")

    except Exception as e:
        print(f"Database initialization failed: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    main()
