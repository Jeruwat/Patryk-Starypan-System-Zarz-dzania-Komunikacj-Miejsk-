# 1. Use a parent image
FROM python:3.10

# 2. Set environment variables
ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

# 3. Install System Dependencies (Crucial for Postgres and Supervisor)
RUN apt-get update && apt-get install -y \
    supervisor \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# 4. Set work directory
WORKDIR /code

# 5. Optimization: Install requirements BEFORE copying code
# This saves you minutes of waiting every time you change a line of code
COPY requirements.txt /code/
RUN pip install --no-cache-dir -r requirements.txt

# 6. Copy the rest of the project
COPY . /code

# 7. Security: Setup user and permissions
RUN useradd -ms /bin/bash django-service && \
    chown -R django-service:django-service /code

# 9. Expose port
EXPOSE 80

# 10. Start server
CMD ["supervisord", "-c", "/code/supervisord.conf"]
