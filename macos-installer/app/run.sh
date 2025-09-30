#!/bin/bash

APP_DIR="/Applications/AirLab-Assistant-Builder"
cd "$APP_DIR"

# Check if already running
if lsof -ti:5000 > /dev/null 2>&1; then
    echo "⚠️  Приложение уже запущено!"
    echo "🌐 Откройте браузер: http://localhost:5000"
    open http://localhost:5000
    exit 0
fi

./start.sh
