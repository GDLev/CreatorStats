#!/bin/sh
# Sets the login for the owner's page (/admin) on the server: sh scripts/admin-login.sh dev|prod
# Asks for a user name and password here. The password is never shown or sent: only its scrypt hash goes into the
# server's .env (ADMIN_USER, ADMIN_PASSWORD_HASH), then the app restarts.
set -eu
case "${1:-}" in
  dev) DIR=/root/creatorstats-dev APP=CreatorStats-dev ;;
  prod) DIR=/root/creatorstars APP=CreatorStats ;;
  *) echo "Użycie: sh scripts/admin-login.sh dev|prod"; exit 1 ;;
esac
HOST=root@10.121.15.176

printf 'Login: '; read -r U
case "$U" in ''|*[!A-Za-z0-9._-]*) echo "Login może mieć tylko litery, cyfry oraz . _ -"; exit 1 ;; esac

trap 'stty echo' EXIT INT TERM
stty -echo
printf 'Hasło: '; read -r P; echo
printf 'Powtórz hasło: '; read -r P2; echo
stty echo
[ "$P" = "$P2" ] || { echo "Hasła się różnią, nic nie zmieniłem."; exit 1; }
[ ${#P} -ge 10 ] || { echo "Hasło musi mieć co najmniej 10 znaków, nic nie zmieniłem."; exit 1; }

H=$(printf %s "$P" | node -e 'const c=require("crypto");let p="";process.stdin.setEncoding("utf8").on("data",d=>p+=d).on("end",()=>{const s=c.randomBytes(16);console.log("scrypt:"+s.toString("hex")+":"+c.scryptSync(p,s,32).toString("hex"))})')
unset P P2

printf 'ADMIN_USER=%s\nADMIN_PASSWORD_HASH=%s\n' "$U" "$H" | ssh "$HOST" "set -e; cd $DIR
grep -v -e '^ADMIN_USER=' -e '^ADMIN_PASSWORD_HASH=' -e '^ADMIN_TOKEN=' .env > .env.new || true
[ -z \"\$(tail -c1 .env.new)\" ] || echo >> .env.new
cat >> .env.new; chmod 600 .env.new; mv .env.new .env
export PATH=/root/.nvm/versions/node/v26.3.0/bin:\$PATH; pm2 restart $APP > /dev/null
echo 'Zapisane. $APP zrestartowany, panel: /admin'"
