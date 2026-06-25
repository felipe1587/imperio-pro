#!/bin/bash

echo "Monitorando alterações em node_modules..."

while true; do
  find node_modules -maxdepth 3 \( -name ".eslint-*" -o -name ".typescript-*" -o -name ".*-*" \) 2>/dev/null
  sleep 2
done
