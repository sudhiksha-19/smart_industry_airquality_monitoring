import sqlite3

# Path to your database
db_path = 'logs/industry_data.db'

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Check all tables
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
tables = cursor.fetchall()

print("\n📂 Available Tables:")
for table in tables:
    print(f" - {table[0]}")

# Check workers table columns
print("\n🔍 Workers Table Columns:")
cursor.execute("PRAGMA table_info(workers);")
columns = cursor.fetchall()

for col in columns:
    print(f" - {col[1]} ({col[2]})")

conn.close()
