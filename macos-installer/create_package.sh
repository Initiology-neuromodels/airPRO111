#!/bin/bash

# Air Lab Assistant Builder v2.0 - Enhanced Package Creator
# Creates MacOS installer with Interactive Tutorial System

set -e

echo "==============================================="
echo "    Creating MacOS Installer Package v3.0"
echo "    Air Lab Assistant Builder"
echo "    With Interactive Tutorial System + Server Fix"
echo "==============================================="

# Clean previous builds
rm -rf AirLab-Assistant-Builder-MacOS.zip
rm -rf app

# Create app directory structure
mkdir -p app

# Copy application files (excluding node_modules and build artifacts)
echo "📋 Copying application files..."
cp -R ../client app/
cp -R ../server app/
cp -R ../shared app/
cp -R ../attached_assets app/
cp ../package.json app/
cp ../package-lock.json app/
cp ../tsconfig.json app/
cp ../vite.config.ts app/
cp ../tailwind.config.ts app/
cp ../postcss.config.js app/
cp ../components.json app/
cp ../drizzle.config.ts app/
cp ../.replit app/ 2>/dev/null || true

# Clean development files from copied directories
echo "🧹 Cleaning development files..."
find app/ -name "node_modules" -type d -exec rm -rf {} + 2>/dev/null || true
find app/ -name ".git" -type d -exec rm -rf {} + 2>/dev/null || true
find app/ -name "dist" -type d -exec rm -rf {} + 2>/dev/null || true
find app/ -name ".env" -type f -delete 2>/dev/null || true

# Update package.json for production
echo "⚙️  Updating package.json for production..."
cat > app/package.json << 'EOF'
{
  "name": "air-lab-assistant-builder",
  "version": "2.0.0",
  "description": "Air Lab Assistant Builder - AI Platform by Initiology AI Systems",
  "main": "server/index.js",
  "type": "module",
  "scripts": {
    "dev": "NODE_ENV=production tsx server/index.ts",
    "start": "NODE_ENV=production tsx server/index.ts",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio"
  },
  "keywords": ["ai", "assistant", "openai", "chat", "platform", "tutorial", "dashboard"],
  "author": "Initiology AI Systems",
  "license": "MIT",
  "dependencies": {
    "@google-cloud/storage": "^7.7.0",
    "@hookform/resolvers": "^3.3.4",
    "@neondatabase/serverless": "^0.9.1",
    "@radix-ui/react-accordion": "^1.1.2",
    "@radix-ui/react-alert-dialog": "^1.0.5",
    "@radix-ui/react-aspect-ratio": "^1.0.3",
    "@radix-ui/react-avatar": "^1.0.4",
    "@radix-ui/react-checkbox": "^1.0.4",
    "@radix-ui/react-collapsible": "^1.0.3",
    "@radix-ui/react-context-menu": "^2.1.5",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-hover-card": "^1.0.7",
    "@radix-ui/react-label": "^2.0.2",
    "@radix-ui/react-menubar": "^1.0.4",
    "@radix-ui/react-navigation-menu": "^1.1.4",
    "@radix-ui/react-popover": "^1.0.7",
    "@radix-ui/react-progress": "^1.0.3",
    "@radix-ui/react-radio-group": "^1.1.3",
    "@radix-ui/react-scroll-area": "^1.0.5",
    "@radix-ui/react-select": "^2.0.0",
    "@radix-ui/react-separator": "^1.0.3",
    "@radix-ui/react-slider": "^1.1.2",
    "@radix-ui/react-slot": "^1.0.2",
    "@radix-ui/react-switch": "^1.0.3",
    "@radix-ui/react-tabs": "^1.0.4",
    "@radix-ui/react-toast": "^1.1.5",
    "@radix-ui/react-toggle": "^1.0.3",
    "@radix-ui/react-toggle-group": "^1.0.4",
    "@radix-ui/react-tooltip": "^1.0.7",
    "@tanstack/react-query": "^5.17.19",
    "@uppy/aws-s3": "^4.0.1",
    "@uppy/core": "^4.0.1",
    "@uppy/dashboard": "^4.0.1",
    "@uppy/drag-drop": "^4.0.1",
    "@uppy/file-input": "^4.0.1",
    "@uppy/progress-bar": "^4.0.1",
    "@uppy/react": "^4.0.1",
    "bcrypt": "^5.1.1",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "cmdk": "^0.2.1",
    "connect-pg-simple": "^9.0.1",
    "date-fns": "^3.3.1",
    "drizzle-kit": "^0.20.14",
    "drizzle-orm": "^0.29.4",
    "drizzle-zod": "^0.5.1",
    "embla-carousel-react": "^8.0.0",
    "express": "^4.18.2",
    "express-session": "^1.18.0",
    "framer-motion": "^11.0.3",
    "google-auth-library": "^9.6.3",
    "googleapis": "^133.0.0",
    "input-otp": "^1.2.4",
    "lucide-react": "^0.323.0",
    "memoizee": "^0.4.15",
    "memorystore": "^1.6.7",
    "next-themes": "^0.2.1",
    "openai": "^4.28.0",
    "openid-client": "^5.6.5",
    "passport": "^0.7.0",
    "passport-local": "^1.0.0",
    "react": "^18.2.0",
    "react-day-picker": "^8.10.0",
    "react-dom": "^18.2.0",
    "react-hook-form": "^7.49.3",
    "react-icons": "^5.0.1",
    "react-resizable-panels": "^2.0.8",
    "recharts": "^2.12.1",
    "tailwind-merge": "^2.2.1",
    "tailwindcss-animate": "^1.0.7",
    "tsx": "^4.7.1",
    "tw-animate-css": "^1.0.1",
    "typescript": "^5.3.3",
    "vaul": "^0.9.0",
    "wouter": "^3.0.0",
    "ws": "^8.16.0",
    "zod": "^3.22.4",
    "zod-validation-error": "^3.0.3"
  },
  "devDependencies": {
    "@tailwindcss/typography": "^0.5.10",
    "@types/bcrypt": "^5.0.2",
    "@types/connect-pg-simple": "^7.0.3",
    "@types/express": "^4.17.21",
    "@types/express-session": "^1.18.0",
    "@types/memoizee": "^0.4.11",
    "@types/node": "^20.11.16",
    "@types/passport": "^1.0.16",
    "@types/passport-local": "^1.0.38",
    "@types/react": "^18.2.55",
    "@types/react-dom": "^18.2.19",
    "@types/ws": "^8.5.10",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.17",
    "esbuild": "^0.20.0",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "vite": "^5.1.1"
  }
}
EOF

# Create enhanced startup scripts
echo "🚀 Creating enhanced startup scripts..."

# Create enhanced start script with tutorial support
cat > app/start.sh << 'EOF'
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
EOF

# Create stop script
cat > app/stop.sh << 'EOF'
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
EOF

# Create run script (wrapper for convenience)
cat > app/run.sh << 'EOF'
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
EOF

# Make scripts executable
chmod +x app/start.sh
chmod +x app/stop.sh
chmod +x app/run.sh

# Add icon and resources
echo "🎨 Adding application icon and resources..."
cp ../attached_assets/лого3_1754808405274.jpg app/icon.png 2>/dev/null || echo "⚠️  Using default icon"

# Create enhanced README for the package
cat > app/README.md << 'EOF'
# Air Lab Assistant Builder v2.0

AI Platform by Initiology AI Systems

## Новые возможности v2.0

🎓 **Интерактивная система обучения**
- Пошаговые подсказки для новых пользователей
- Подсветка важных элементов интерфейса
- Валидация каждого шага настройки
- Автоматический запуск руководства для новичков

🚀 **Улучшенный интерфейс**
- Адаптивные позиции подсказок
- Прогресс-бар выполнения задач
- Улучшенная навигация по шагам
- Визуальные индикаторы завершения

## Запуск приложения

### Быстрый старт
```bash
./run.sh
```

### Управление сервером
```bash
./start.sh  # Запуск с подробным выводом
./stop.sh   # Остановка сервера
```

## Информация для входа

- **Администратор**: admin / admin
- **Лицензионный ключ**: 0403198422061962
- **URL**: http://localhost:5000

## Активационные коды тарифов

- **BASIC**: 1962
- **PRO**: 1963  
- **PREMIUM**: 1964

## Техническая поддержка

При возникновении проблем:
1. Проверьте логи: `logs/server.log`
2. Убедитесь что PostgreSQL запущен
3. Проверьте доступность порта 5000

## Возможности платформы

- Создание и управление AI-ассистентами
- Интеграция с OpenAI API
- Система тарификации и активации
- Дизайнер виджетов чата
- Экспорт в PDF
- Интерактивное обучение
EOF

echo "📦 Creating installer package..."

# Create enhanced ZIP package
zip -r AirLab-Assistant-Builder-MacOS.zip install.sh app README.md -x "*.DS_Store" "create_package.sh"

echo ""
echo "✅ Package created successfully!"
echo "📦 Package: AirLab-Assistant-Builder-MacOS.zip"
echo "📊 Version: 3.0 (with Interactive Tutorial System + Server Fix)"
echo "📁 Размер пакета: $(du -h AirLab-Assistant-Builder-MacOS.zip | cut -f1)"
echo ""
echo "🚀 Installation instructions:"
echo "1. Extract the ZIP file"
echo "2. Open Terminal in the extracted folder"  
echo "3. Run: chmod +x install.sh && ./install.sh"
echo ""
echo "🎯 New Features in v3.0:"
echo "   • Interactive step-by-step tutorial system"
echo "   • Enhanced user onboarding experience"
echo "   • Adaptive tooltip positioning"
echo "   • Progress tracking and validation"
echo "   • Automatic tutorial launch for new users"
echo "   • FIXED: Server startup issues (npm run start instead of npm run dev)"
echo "   • FIXED: Database configuration and environment variables"
echo ""
echo "==============================================="