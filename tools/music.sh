#!/bin/sh
# The free library in assets/music: Kevin MacLeod's tracks from incompetech.com (Creative Commons: By Attribution 4.0),
# cut to their first 70 seconds with a 3 second fade and made smaller (a shared video is at most 60 seconds).
# The credit in app/js/tracks.js says they were shortened, as the licence asks. Needs curl and ffmpeg.
# Usage: sh tools/music.sh            (titles and ids below must match app/js/tracks.js)
set -e
cd "$(dirname "$0")/.."
mkdir -p assets/music
tmp=$(mktemp -d)
while IFS='|' read -r id title; do
  [ -z "$id" ] && continue
  [ -f "assets/music/$id.mp3" ] && continue
  url="https://incompetech.com/music/royalty-free/mp3-royaltyfree/$(printf %s "$title" | sed 's/ /%20/g').mp3"
  curl -sSf --max-time 900 -A "Mozilla/5.0" -o "$tmp/in.mp3" "$url"
  ffmpeg -nostdin -v error -y -i "$tmp/in.mp3" -t 70 -af "afade=t=out:st=67:d=3" -ac 2 -ar 44100 -b:a 128k -map_metadata -1 "assets/music/$id.mp3"
  echo "assets/music/$id.mp3 $(wc -c < "assets/music/$id.mp3") bytes"
done <<'LIST'
carefree|Carefree
wholesome|Wholesome
inspired|Inspired
pamgaea|Pamgaea
hyperfun|Hyperfun
relaxing-piano-music|Relaxing Piano Music
heartwarming|Heartwarming
dreams-become-real|Dreams Become Real
monkeys-spinning-monkeys|Monkeys Spinning Monkeys
sneaky-snitch|Sneaky Snitch
investigations|Investigations
cheery-monday|Cheery Monday
life-of-riley|Life of Riley
thinking-music|Thinking Music
soaring|Soaring
LIST
rm -rf "$tmp"
