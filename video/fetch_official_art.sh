#!/bin/sh
# 東北ずん子・ずんだもんプロジェクト公式イラストを assets/official に取得する(公式ガイドライン準拠で使用)
set -e
cd "$(dirname "$0")"
mkdir -p assets/official && cd assets/official
for p in zundamon/zunmon002.png methane/met004.png; do
  [ -f "$(basename $p)" ] || curl -fsSL -o "$(basename $p)" "https://zunko.jp/sozai/$p"
done
