#!/bin/zsh
# ダブルクリックで起動（macOS）
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then npm install; fi
npm run dev
