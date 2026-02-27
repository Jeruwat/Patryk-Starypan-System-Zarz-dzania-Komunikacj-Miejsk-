import subprocess


def run_command(command):
    subprocess.run(command, shell=True, check=True)


# Run migrations
run_command("python manage.py makemigrations")
run_command("python manage.py migrate")
run_command("python manage.py collectstatic --noinput")

# Run the command
try:
    run_command("python manage.py createsuperuser --no-input --email admin@admin.com")
except:
    pass

# Start Uvicorn with 4 workers
run_command(
    "uvicorn core.asgi:application --host 0.0.0.0 --port 80 --workers 4 --reload"
)
