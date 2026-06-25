#!/bin/bash

echo "===== IMPERIO BUILD SCAN ====="
echo "Data: $(date)"
echo

echo "===== NODE ====="
node -v
npm -v

echo
echo "===== TYPESCRIPT ====="
npx tsc -v

echo
echo "===== PACKAGE ====="
pwd

echo
echo "===== A2A SERVER FILES ====="
find packages/a2a-server/src -type f | sort

echo
echo "===== TSC CHECK ====="
cd packages/a2a-server
npx tsc --noEmit --pretty false --diagnostics

echo
echo "===== IMPORT SEARCH ====="
grep -R -n "Gemini\|Google LLC\|Imperio CLI\|GEMINI.md" src || true

echo
echo "===== BUILD OUTPUT ====="
find . -maxdepth 2 -type d \( -name dist -o -name build \)

echo
echo "===== END SCAN ====="
