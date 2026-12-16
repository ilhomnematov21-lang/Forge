#!/bin/sh
set -eu
password_file=/var/lib/grafana/admin-password
if [ ! -s "$password_file" ]; then
  umask 077
  od -An -N24 -tx1 /dev/urandom | tr -d ' \n' > "$password_file"
fi
export GF_SECURITY_ADMIN_PASSWORD__FILE="$password_file"
exec /run.sh
