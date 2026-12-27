#!/bin/sh
# Run "node scripts/fetch-model.cjs" and "npm ci --prefix film" first.
set -eu
cd "$(dirname "$0")/.."
mkdir -p output
node film/feature/export.cjs video
ffmpeg -v error -nostdin -y -i film/feature/master.mp4 -i film/feature/summer.m4a \
  -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart output/weights.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames:format=duration output/weights.mp4
