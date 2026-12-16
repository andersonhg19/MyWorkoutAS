#!/bin/bash
# MyWorkoutAS: prepara esta Mac para compilar la app del iPhone y del reloj de la casa.
#
# Cómo se usa (en Terminal, una sola línea; no la pegues en otro lado):
#   curl -fsSL https://raw.githubusercontent.com/andersonhg19/MyWorkoutAS/main/herramientas/mac/preparar.sh -o /tmp/preparar.sh && bash /tmp/preparar.sh
# Para quitarlo todo algún día:
#   curl -fsSL https://raw.githubusercontent.com/andersonhg19/MyWorkoutAS/main/herramientas/mac/preparar.sh -o /tmp/preparar.sh && bash /tmp/preparar.sh --deshacer
#
# Qué hace, y nada más:
#   1. Crea un usuario aparte, "MyWorkoutAS", SIN permisos de administrador. Tus archivos y tus apps no se tocan.
#   2. Deja entrar por SSH SOLO a ese usuario y SOLO con una llave (nunca con clave).
#   3. Instala Tailscale y une esta Mac a la red privada de la casa (Anderson aprueba desde su teléfono).
#   4. Programa que la Mac despierte de madrugada (para renovar la app sola) y deja listo Xcode.
# Se puede correr varias veces: lo que ya está hecho, lo salta.
set -euo pipefail

USUARIO="myworkoutas"
LLAVE="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIL/6MfWlxq+ugJu9Pk1fwg6ZLf5ZMUJT+uD5NYFEdsJ1 claude-myworkoutas-mac"
SSHD="/etc/ssh/sshd_config.d/000-myworkoutas.conf"
TS="/Applications/Tailscale.app/Contents/MacOS/Tailscale"

verde() { printf '\033[1;32m%s\033[0m\n' "$1"; }
amarillo() { printf '\033[1;33m%s\033[0m\n' "$1"; }
paso() { printf '\n\033[1;36m== %s ==\033[0m\n' "$1"; }
seguir() { read -r -p "$1 (toca Enter para seguir) " _; }

if [[ "${1:-}" == "--deshacer" ]]; then
  paso "Quitando lo que instaló MyWorkoutAS"
  sudo -v
  sudo rm -f "$SSHD"
  sudo dseditgroup -o edit -d "$USUARIO" -t user com.apple.access_ssh 2>/dev/null || true
  if id "$USUARIO" >/dev/null 2>&1; then sudo sysadminctl -deleteUser "$USUARIO"; fi
  sudo launchctl bootout system /System/Library/LaunchDaemons/ssh.plist 2>/dev/null || true
  sudo pmset repeat cancel
  [[ -x "$TS" ]] && "$TS" logout 2>/dev/null || true
  verde "Listo. Si quieres, borra también la app Tailscale de la carpeta Aplicaciones."
  exit 0
fi

clear
cat <<'TXT'
Hola. Esto prepara la Mac para la app de entreno de Anderson. Toma unos 5 minutos.

  - Se crea un usuario aparte, "MyWorkoutAS". Tus archivos y tus apps no se tocan.
  - Solo ese usuario se podrá usar desde lejos, y solo con una llave segura (no con clave).
  - Te pedirá tu clave de la Mac. Al escribirla no se ve nada: es normal, escríbela y toca Enter.
  - Si en algún momento algo sale en rojo o no entiendes, toma una foto y mándasela a Anderson.
TXT
read -r -p "¿Seguimos? Escribe s y toca Enter: " r
[[ "$r" == [sS]* ]] || exit 0

paso "0. Revisando la Mac"
VERSION=$(sw_vers -productVersion)
CHIP=$(uname -m)
echo "macOS $VERSION · chip $CHIP"
if [[ "$CHIP" != "arm64" ]]; then
  amarillo "Esta Mac tiene chip Intel. El Xcode que pide el iPhone de Anderson (iOS 27) ya no funciona en Intel."
  amarillo "No sigas: mándale a Anderson una foto de esta pantalla."
  exit 1
fi
MAYOR=${VERSION%%.*}; RESTO=${VERSION#*.}; MENOR=${RESTO%%.*}; [[ "$RESTO" == "$VERSION" ]] && MENOR=0
if (( MAYOR < 26 || (MAYOR == 26 && MENOR < 6) )); then
  amarillo "Hace falta macOS 26.6 o más nuevo (tienes $VERSION)."
  amarillo "Actualiza en Ajustes del Sistema > General > Actualización de software y vuelve a correr esto."
  open "x-apple.systempreferences:com.apple.Software-Update-Settings.extension" || true
  exit 1
fi
sudo -v

paso "1. Usuario aparte \"MyWorkoutAS\""
if id "$USUARIO" >/dev/null 2>&1; then
  echo "Ya existe."
else
  echo "Ahora inventa una clave para ese usuario nuevo (no la tuya): te la pedirá dos veces."
  echo "Anótala en un papel y dásela a Anderson en persona."
  sudo sysadminctl -addUser "$USUARIO" -fullName "MyWorkoutAS" -password - -home "/Users/$USUARIO"
  verde "Usuario creado (sin permisos de administrador)."
fi
if [[ ! -d "/Users/$USUARIO" ]]; then
  sudo createhomedir -c -u "$USUARIO" >/dev/null 2>&1 || sudo mkdir -p "/Users/$USUARIO"
fi
sudo chown "$USUARIO:staff" "/Users/$USUARIO"
sudo chmod 755 "/Users/$USUARIO"

paso "2. Entrada segura solo para ese usuario"
sudo mkdir -p "/Users/$USUARIO/.ssh"
echo "$LLAVE" | sudo tee "/Users/$USUARIO/.ssh/authorized_keys" >/dev/null
sudo chmod 700 "/Users/$USUARIO/.ssh"
sudo chmod 600 "/Users/$USUARIO/.ssh/authorized_keys"
sudo chown -R "$USUARIO:staff" "/Users/$USUARIO/.ssh"
sudo mkdir -p /etc/ssh/sshd_config.d
# 000- para que se lea antes que el 100-macos.conf de Apple: en SSH gana el primero.
printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin no\nAllowUsers %s\n' "$USUARIO" | sudo tee "$SSHD" >/dev/null
sudo dseditgroup -o read com.apple.access_ssh >/dev/null 2>&1 || sudo dseditgroup -o create -q com.apple.access_ssh
sudo dseditgroup -o edit -a "$USUARIO" -t user com.apple.access_ssh
if ! sudo systemsetup -setremotelogin on >/dev/null 2>&1; then
  sudo launchctl enable system/com.openssh.sshd 2>/dev/null || true
  sudo launchctl bootstrap system /System/Library/LaunchDaemons/ssh.plist 2>/dev/null || true
fi
sleep 2
if nc -z 127.0.0.1 22 >/dev/null 2>&1; then
  verde "Entrada segura activa."
else
  amarillo "Falta un permiso. Se abrirá Ajustes > General > Compartir:"
  amarillo "  enciende \"Sesión remota\" y, en la (i), deja en la lista solo a MyWorkoutAS."
  open "x-apple.systempreferences:com.apple.Sharing-Settings.extension" || true
  seguir "Cuando lo hayas encendido,"
fi

paso "3. Tailscale (la red privada de la casa)"
if [[ ! -x "$TS" ]]; then
  echo "Descargando Tailscale…"
  curl -fsSL -o /tmp/tailscale.pkg "https://pkgs.tailscale.com/stable/Tailscale-latest-macos.pkg"
  sudo installer -pkg /tmp/tailscale.pkg -target / >/dev/null
  rm -f /tmp/tailscale.pkg
fi
open -a Tailscale
amarillo "La Mac va a mostrar avisos de Tailscale (agregar una configuración de VPN, permitir una extensión)."
amarillo "En todos toca Permitir. Si te pide tu clave o tu huella, dásela."
seguir "Cuando ya no salgan más avisos,"
if "$TS" status >/dev/null 2>&1; then
  echo "Ya estaba conectada."
else
  echo "Ahora sale un código QR. Tómale una foto y mándasela a Anderson: él lo escanea y aprueba."
  "$TS" up --hostname "mac-myworkoutas" --qr --timeout 30m
fi
verde "Mac conectada a la red de la casa."

paso "4. Despertar de madrugada y Xcode"
# Despierta a las 3:30 para renovar la app; no cambia cuándo se duerme ni el brillo.
sudo pmset repeat wakeorpoweron MTWRFSU 03:30:00
if [[ -d /Applications/Xcode.app ]]; then
  sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
  sudo xcodebuild -license accept >/dev/null 2>&1 || true
  sudo xcodebuild -runFirstLaunch >/dev/null 2>&1 || true
  sudo DevToolsSecurity -enable >/dev/null 2>&1 || true
  verde "Xcode listo."
  XCODE=si
else
  amarillo "Falta Xcode. Se abrirá la App Store: toca Obtener (es grande, puede tardar una hora o más)."
  amarillo "Cuando termine, vuelve a pegar el mismo comando: esta vez será rapidito."
  open "macappstore://apps.apple.com/app/id497799835" || true
  XCODE=no
fi

paso "Listo"
if [[ "$XCODE" == si ]]; then
  verde "Todo quedó listo. Mándale a Anderson una foto de esta pantalla. ¡Gracias!"
else
  verde "Casi todo listo: solo falta Xcode. Mándale a Anderson una foto de esta pantalla."
fi
echo "Esta Mac se llama mac-myworkoutas en la red de la casa."
