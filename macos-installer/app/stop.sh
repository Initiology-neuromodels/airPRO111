#!/bin/bash

echo "🛑 Остановка Air Lab Assistant Builder..."

# Find and kill Node.js processes on port 5000
PID=$(lsof -ti:5000 2>/dev/null)
if [ ! -z "$PID" ]; then
    echo "⏹️  Остановка сервера (PID: $PID)..."
    kill $PID
    sleep 2
    
    # Force kill if still running
    if ps -p $PID > /dev/null 2>&1; then
        kill -9 $PID
    fi
    
    echo "✅ Сервер остановлен"
else
    echo "ℹ️  Сервер не запущен"
fi

# Also stop any remaining node processes related to the app
pkill -f "tsx server/index.ts" 2>/dev/null || true

echo "🔄 Все процессы приложения остановлены"
