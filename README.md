Run once:
pip install flask mysql-connector-python

mysql -u root -p < database/sample_data.sql

Run every time:
python app.py <MYSQL_PASSWORD>
