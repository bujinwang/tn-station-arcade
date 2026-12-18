#!/bin/bash
# Launch only an installed Unity 6.3 Editor. No downloads or shell configuration changes.
set -eu
cd "$(dirname "$0")"
editor="${UNITY_EDITOR:-}"
if [ -z "$editor" ]; then
  editor=$(find /Applications/Unity/Hub/Editor -path '*/6000.3.*/Unity.app/Contents/MacOS/Unity' -type f 2>/dev/null | awk -F/ '{ split($6, v, "."); printf "%06d %s\n", v[3]+0,$0 }' | sort -nr | head -1 | cut -d' ' -f2-)
fi
if [ ! -x "$editor" ];then
  echo "Unity 6.3 was not found. Add this folder in Unity Hub and open it with Unity 6.3."
  exit 1
fi
exec "$editor" -projectPath "$PWD" -openfile "$PWD/Assets/Scenes/Station.unity"
