#!/bin/sh
set -e

if [ -n "$DB_HOST" ]; then
  echo "Waiting for database at $DB_HOST:${DB_PORT:-5432}..."
  until python -c "
import psycopg2, os, sys
try:
    psycopg2.connect(
        dbname=os.environ.get('DB_NAME', 'gacm_contracts'),
        user=os.environ.get('DB_USER', 'gacm'),
        password=os.environ.get('DB_PASSWORD', 'gacm'),
        host=os.environ.get('DB_HOST', 'localhost'),
        port=os.environ.get('DB_PORT', '5432'),
        sslmode=os.environ.get('DB_SSLMODE', 'prefer'),
    )
except Exception:
    sys.exit(1)
"; do
    sleep 1
  done
  echo "Database is up."
fi

python manage.py migrate --noinput

case "${DEBUG:-False}" in
  1|true|True|TRUE) IS_DEBUG=true ;;
  *) IS_DEBUG=false ;;
esac

case "${DEMO_MODE:-False}" in
  1|true|True|TRUE) IS_DEMO=true ;;
  *) IS_DEMO=false ;;
esac

case "${SEED_DEMO_DATA:-False}" in
  1|true|True|TRUE) SEED_ENABLED=true ;;
  *) SEED_ENABLED=false ;;
esac

if [ "$SEED_ENABLED" = "true" ]; then
  if [ "$IS_DEMO" = "true" ]; then
    echo "DEMO_MODE=true: cargando escenario ficticio..."
    python manage.py seed_demo_data
  elif [ "$IS_DEBUG" = "true" ]; then
    echo "SEED_DEMO_DATA=true: cargando usuarios de prueba..."
    python manage.py seed_users
  else
    echo "SEED_DEMO_DATA requiere DEBUG o DEMO_MODE explícito." >&2
    exit 1
  fi
else
  echo "SEED_DEMO_DATA no está activo, se omite la carga de datos de prueba."
fi

if [ "$IS_DEBUG" = "true" ]; then
  exec python manage.py runserver 0.0.0.0:8000
fi

python manage.py collectstatic --noinput
exec gunicorn config.wsgi:application \
  --bind "0.0.0.0:${PORT:-8000}" \
  --workers 1 \
  --threads 4 \
  --timeout 120
