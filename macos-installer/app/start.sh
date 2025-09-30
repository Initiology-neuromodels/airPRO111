#!/bin/bash

# Air Lab Assistant Builder v3.0 - Enhanced Startup Script  
# Mac OS Version with Interactive Tutorial System + Server Fix

APP_DIR="/Applications/AirLab-Assistant-Builder"
cd "$APP_DIR"

echo "🚀 Запуск Air Lab Assistant Builder v3.0..."
echo "🎯 Платформа с интерактивными подсказками для создания ассистентов"

# Check if PostgreSQL is running
if ! pgrep -x "postgres" > /dev/null; then
    echo "🐘 Запуск PostgreSQL..."
    brew services start postgresql@15 >/dev/null 2>&1
    sleep 3
fi

# Set up environment variables
export DATABASE_URL="postgresql://postgres:password@localhost:5432/assistant_platform"

# Create database if it doesn't exist
echo "🗄️  Настройка базы данных..."
createdb assistant_platform >/dev/null 2>&1 || echo "База данных уже существует"

# Ensure database exists and is initialized
echo "🔄 Инициализация схемы базы данных..."
npm run db:push >/dev/null 2>&1 || echo "База данных уже готова"

# Build the application if needed
if [ ! -d "dist" ]; then
    echo "🔨 Сборка приложения..."
    npm run build >/dev/null 2>&1
fi

echo "🌐 Запуск веб-сервера..."
echo "📱 Приложение будет доступно по адресу: http://localhost:5000"
echo "🔑 Администратор: admin / admin"
echo "🗝️  Лицензионный ключ: 0403198422061962"
echo "🎓 Новые функции: Интерактивное руководство + исправлен запуск сервера!"
echo ""
echo "⏳ Ожидание запуска сервера..."

# Create log directory
mkdir -p logs

# Start the application in background with logging
NODE_ENV=production npm run start > logs/server.log 2>&1 &
SERVER_PID=$!

# Wait a moment for server to start
sleep 5

# Check if server is running
if ps -p $SERVER_PID > /dev/null; then
    echo "✅ Сервер запущен успешно (PID: $SERVER_PID)"
    
    # Open browser
    open http://localhost:5000
    
    echo ""
    echo "🖥️  Приложение запущено!"
    echo "📝 Для остановки используйте: ./stop.sh"
    echo "📊 Логи сервера: logs/server.log"
    echo ""
    echo "🎯 Новые возможности v3.0:"
    echo "   • Интерактивная система подсказок для новичков"
    echo "   • Пошаговое руководство создания ассистентов"
    echo "   • Улучшенный интерфейс с подсветкой элементов"
    echo "   • Валидация каждого шага настройки"
    echo "   • Исправлен запуск сервера (npm run start вместо npm run dev)"
    echo "   • Автоматическая настройка базы данных PostgreSQL"
    echo ""
    echo "Нажмите Ctrl+C для выхода из мониторинга сервера..."
    
    # Keep script running to monitor server
    wait $SERVER_PID
else
    echo "❌ Ошибка запуска сервера"
    echo "📊 Проверьте логи: logs/server.log"
    exit 1
fi
