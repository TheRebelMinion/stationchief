#!/bin/bash
# Unpacks public/ beside the live folder, then swaps it in, so visitors never see half an update.
set -euo pipefail
for n in SG_HOST SG_USER SG_KEY; do [ -n "${!n:-}" ] || { echo "::error::The secret $n is missing. Add it under Settings, Secrets and variables, Actions."; exit 1; }; done
[[ "$SG_HOST" =~ ^[[:space:]]*[A-Za-z0-9.-]{3,253}[[:space:]]*$ ]] || { echo "::error::SG_HOST should be only the hostname from SSH Credentials."; exit 1; }
[[ "$SG_USER" =~ ^[[:space:]]*[A-Za-z0-9._-]{1,64}[[:space:]]*$ ]] || { echo "::error::SG_USER should be only the username from SSH Credentials."; exit 1; }
[ -s public/index.html ] || { echo "::error::public/index.html is missing, so nothing was sent."; exit 1; }
umask 077; T=$(mktemp -d); trap 'rm -rf "$T"; ssh-agent -k >/dev/null 2>&1 || true' EXIT
SG_HOST=$(tr -d '[:space:]' <<<"$SG_HOST"); SG_USER=$(tr -d '[:space:]' <<<"$SG_USER")
printf '%s\n' "$SG_KEY" | tr -d '\r' > "$T/key"
printf '#!/bin/sh\n[ -e "%s" ] && exit 1\n: > "%s"\nprintf "%%s\\n" "$SG_PASS"\n' "$T/asked" "$T/asked" > "$T/ask"; chmod 700 "$T/ask"
eval "$(ssh-agent -s)" >/dev/null
SSH_ASKPASS="$T/ask" SSH_ASKPASS_REQUIRE=force timeout 20 ssh-add -q "$T/key" </dev/null 2>/dev/null || {
  if grep -qE '^(ssh-|ecdsa-)' "$T/key"; then echo "::error::SG_KEY holds the public key. It needs the private key, the long block with BEGIN and END lines."
  elif ! grep -q 'BEGIN .*PRIVATE KEY' "$T/key" || ! grep -q 'END .*PRIVATE KEY' "$T/key"; then echo "::error::SG_KEY is not a whole private key. It should start with a BEGIN line and finish with an END line."
  elif [ -z "${SG_PASS:-}" ]; then echo "::error::This key has a passphrase, so add it as the secret SG_PASS."
  else echo "::error::The passphrase in SG_PASS does not open this key."; fi; exit 1; }
tar -C public -czf - . | ssh -p "${SG_PORT:-18765}" -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile="$T/hosts" -o ConnectTimeout=30 -o BatchMode=yes "$SG_USER@$SG_HOST" "SITE='$SITE' FOLDER='$FOLDER' bash -c '
set -eu
root=\$HOME/www/\$SITE; web=\$root/public_html
[ -d \"\$web\" ] || { echo \"Could not find \$web on the server.\"; exit 3; }
new=\$root/\$FOLDER.new; old=\$root/\$FOLDER.previous
rm -rf \"\$new\"; mkdir -p \"\$new\"; tar -xzf - -C \"\$new\"
[ -s \"\$new/index.html\" ] || { echo \"The upload was incomplete, so the site was left alone.\"; exit 4; }
find \"\$new\" -type d -exec chmod 755 {} +; find \"\$new\" -type f -exec chmod 644 {} +
rm -rf \"\$old\"; if [ -e \"\$web/\$FOLDER\" ]; then mv \"\$web/\$FOLDER\" \"\$old\"; fi
mv \"\$new\" \"\$web/\$FOLDER\"; echo \"Updated \$SITE/\$FOLDER: \$(find \"\$web/\$FOLDER\" -type f | wc -l) files.\"
'"
