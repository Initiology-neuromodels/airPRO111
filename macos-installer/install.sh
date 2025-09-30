#!/bin/bash

# Air Lab Assistant Builder - Mac OS Installer
# Copyright (c) 2025 Initiology AI Systems

set -e

echo "==============================================="
echo "    Air Lab Assistant Builder Installer"
echo "    AI Platform by Initiology AI Systems"
echo "==============================================="
echo ""

# Check if running on macOS
if [[ "$OSTYPE" != "darwin"* ]]; then
    echo "❌ Ошибка: Данный установщик предназначен только для Mac OS"
    exit 1
fi

# Create application directory
APP_DIR="/Applications/AirLab-Assistant-Builder"
echo "📁 Создание директории приложения..."
sudo mkdir -p "$APP_DIR"

# Copy application files
echo "📋 Копирование файлов приложения..."
sudo cp -R ./app/* "$APP_DIR/"

# Make scripts executable
sudo chmod +x "$APP_DIR/start.sh"
sudo chmod +x "$APP_DIR/stop.sh"

# Check and install Node.js if needed
if ! command -v node &> /dev/null; then
    echo "📦 Установка Node.js..."
    
    # Check if Homebrew is installed
    if ! command -v brew &> /dev/null; then
        echo "🍺 Установка Homebrew..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        
        # Add Homebrew to PATH
        if [[ -f ~/.zshrc ]]; then
            echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zshrc
            eval "$(/opt/homebrew/bin/brew shellenv)"
        elif [[ -f ~/.bash_profile ]]; then
            echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.bash_profile
            eval "$(/opt/homebrew/bin/brew shellenv)"
        fi
    fi
    
    # Install Node.js via Homebrew
    brew install node
    
    echo "✅ Node.js успешно установлен"
else
    echo "✅ Node.js уже установлен"
fi

# Check and install PostgreSQL if needed
if ! command -v psql &> /dev/null; then
    echo "🐘 Установка PostgreSQL..."
    brew install postgresql@15
    brew services start postgresql@15
    
    # Add PostgreSQL to PATH
    if [[ -f ~/.zshrc ]]; then
        echo 'export PATH="/opt/homebrew/opt/postgresql@15/bin:$PATH"' >> ~/.zshrc
    elif [[ -f ~/.bash_profile ]]; then
        echo 'export PATH="/opt/homebrew/opt/postgresql@15/bin:$PATH"' >> ~/.bash_profile
    fi
    
    export PATH="/opt/homebrew/opt/postgresql@15/bin:$PATH"
    echo "✅ PostgreSQL успешно установлен"
else
    echo "✅ PostgreSQL уже установлен"
fi

# Install application dependencies
echo "📦 Установка зависимостей приложения..."
cd "$APP_DIR"
sudo npm install

# Setup database
echo "🗄️  Настройка базы данных..."

# Wait for PostgreSQL to be ready
sleep 2

# Create database user and database using local postgres (Mac OS default)
createuser -d airlab_user 2>/dev/null || echo "Пользователь уже существует"
createdb -O airlab_user airlab_db 2>/dev/null || echo "База данных уже существует"

# Set password for user (if needed)
psql -d postgres -c "ALTER USER airlab_user WITH PASSWORD 'airlab_password';" 2>/dev/null || true

# Set environment variables
echo "⚙️  Настройка переменных окружения..."
cat > "$APP_DIR/.env" << EOF
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://airlab_user:airlab_password@localhost:5432/airlab_db
PGHOST=localhost
PGPORT=5432
PGUSER=airlab_user
PGPASSWORD=airlab_password
PGDATABASE=airlab_db
OPENAI_API_KEY=your_openai_api_key_here
EOF

# Create desktop entry
echo "🖥️  Создание ярлыка приложения..."
cat > ~/Desktop/"Air Lab Assistant.command" << EOF
#!/bin/bash
cd "/Applications/AirLab-Assistant-Builder"
./run.sh
EOF

chmod +x ~/Desktop/"Air Lab Assistant.command"

# Create Applications folder entry with improved app bundle
echo "🖱️  Создание app bundle..."
sudo mkdir -p "/Applications/AirLab-Assistant-Builder.app/Contents/MacOS"
sudo mkdir -p "/Applications/AirLab-Assistant-Builder.app/Contents/Resources"

# Copy icon to app bundle
if [ -f "$APP_DIR/icon.png" ]; then
    sudo cp "$APP_DIR/icon.png" "/Applications/AirLab-Assistant-Builder.app/Contents/Resources/icon.icns"
fi

cat > "/tmp/Info.plist" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>AirLabLauncher</string>
    <key>CFBundleIdentifier</key>
    <string>com.initiology.airlab.assistant-builder</string>
    <key>CFBundleName</key>
    <string>Air Lab Assistant Builder</string>
    <key>CFBundleDisplayName</key>
    <string>Air Lab Assistant Builder v2.0</string>
    <key>CFBundleVersion</key>
    <string>2.0.0</string>
    <key>CFBundleShortVersionString</key>
    <string>2.0</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleIconFile</key>
    <string>icon</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.15</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSAppTransportSecurity</key>
    <dict>
        <key>NSAllowsLocalNetworking</key>
        <true/>
        <key>NSAllowsArbitraryLoads</key>
        <true/>
    </dict>
</dict>
</plist>
EOF

sudo cp "/tmp/Info.plist" "/Applications/AirLab-Assistant-Builder.app/Contents/Info.plist"
rm "/tmp/Info.plist"

# Create launcher script
cat > "/tmp/AirLabLauncher" << EOF
#!/bin/bash

# Air Lab Assistant Builder v2.0 Launcher
cd "/Applications/AirLab-Assistant-Builder"

# Check if already running
if lsof -ti:5000 > /dev/null 2>&1; then
    echo "Application already running, opening browser..."
    open http://localhost:5000
    exit 0
fi

# Show loading notification
osascript -e 'display notification "Запуск Air Lab Assistant Builder..." with title "Assistant Builder"'

# Start the application in background
./run.sh &

# Wait for server to start
sleep 3

# Open browser
open http://localhost:5000

# Show ready notification
osascript -e 'display notification "Приложение готово к использованию!" with title "Assistant Builder"'
EOF

sudo cp "/tmp/AirLabLauncher" "/Applications/AirLab-Assistant-Builder.app/Contents/MacOS/AirLabLauncher"
sudo chmod +x "/Applications/AirLab-Assistant-Builder.app/Contents/MacOS/AirLabLauncher"
rm "/tmp/AirLabLauncher"

# Initialize database with demo data
echo "🔄 Инициализация базы данных..."
cd "$APP_DIR"
npm run db:push

# Build the application
echo "🔨 Сборка приложения..."
npm run build

echo ""
echo "🎉 Установка Air Lab Assistant Builder v2.0 завершена успешно!"
echo ""
echo "📋 Информация для входа:"
echo "   🌐 URL: http://localhost:5000"
echo "   👤 Администратор: admin / admin"
echo "   🗝️  Лицензионный ключ: 0403198422061962"
echo ""
echo "🎯 Активационные коды тарифов:"
echo "   📦 BASIC: 1962"
echo "   🚀 PRO: 1963"
echo "   💎 PREMIUM: 1964"
echo ""
echo "🚀 Способы запуска приложения:"
echo "   1. 🖱️  Двойной клик по 'AirLab-Assistant-Builder' в Applications"
echo "   2. 🖥️  Ярлык 'Air Lab Assistant' на рабочем столе"
echo "   3. 💻 Терминал: /Applications/AirLab-Assistant-Builder/run.sh"
echo ""
echo "🎓 Новые возможности v2.0:"
echo "   • Интерактивная система обучения для новых пользователей"
echo "   • Пошаговые подсказки при создании ассистентов"
echo "   • Кнопка 'Инструкция' для повторного запуска руководства"
echo "   • Адаптивные позиции подсказок и валидация шагов"
echo ""
echo "⚠️  Важные настройки:"
echo "   📝 OpenAI API ключ: $APP_DIR/.env"
echo "   📊 Логи сервера: $APP_DIR/logs/server.log"
echo "   🔧 Управление: ./start.sh | ./stop.sh | ./run.sh"
echo ""
echo "🆘 Техническая поддержка:"
echo "   • Проверьте статус PostgreSQL: brew services list"
echo "   • Освободите порт 5000: lsof -ti:5000 | xargs kill"
echo "   • Перезапуск базы данных: npm run db:push"
echo ""
echo "==============================================="
echo "   🎊 Добро пожаловать в Air Lab Assistant Builder v2.0!"
echo "   🤖 Создавайте умных ассистентов с интерактивными подсказками"
echo "==============================================="