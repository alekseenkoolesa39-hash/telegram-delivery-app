/**
 * Telegram Mini App интеграция
 */

const TelegramService = {
    isTelegram: false,
    user: null,
    tg: null,

    init: function() {
        // Проверяем, запущено ли в Telegram
        if (window.Telegram && Telegram.WebApp) {
            this.tg = Telegram.WebApp;
            this.isTelegram = true;

            console.log('📱 Running in Telegram Web App');

            // Настройка приложения
            this.setupTelegramApp();

            // Получение данных пользователя
            this.getUserData();

            // Настройка темной темы
            this.setupTheme();

            return true;
        }

        console.log('🌐 Running in browser mode');
        return false;
    },

    setupTelegramApp: function() {
        // Раскрываем на весь экран
        this.tg.expand();

        // Включаем подтверждение выхода
        this.tg.enableClosingConfirmation();

        // Устанавливаем цвета
        this.tg.setHeaderColor('#4361ee');
        this.tg.setBackgroundColor('#f8f9fa');

        // Настройка кнопки "Назад"
        this.tg.BackButton.show();
        this.tg.BackButton.onClick(() => {
            if (window.App && window.App.state.currentScreen !== 'roleScreen') {
                window.App.switchToScreen('roleScreen');
            } else {
                this.tg.close();
            }
        });

        // Обработчик изменения темы
        this.tg.onEvent('themeChanged', this.handleThemeChange.bind(this));

        // Обработчик изменения viewport
        this.tg.onEvent('viewportChanged', this.handleViewportChange.bind(this));
    },

    getUserData: function() {
        const initDataUnsafe = this.tg.initDataUnsafe || {};
        this.user = initDataUnsafe.user || null;

        if (this.user) {
            console.log('👤 Telegram User:', this.user);

            // Обновляем имя в интерфейсе
            const userNameElement = document.getElementById('userName');
            if (userNameElement && this.user.first_name) {
                userNameElement.textContent = this.user.first_name;
            }

            // Сохраняем для использования в приложении
            window.telegramUser = this.user;

            // Авторизуемся на бэкенде
            this.authenticateWithBackend();
        }
    },

    authenticateWithBackend: async function() {
        try {
            const initData = this.tg.initData || '';

            const response = await fetch('https://ваш-бэкенд.com/api/auth/telegram', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    init_data: initData
                })
            });

            const result = await response.json();

            if (result.success && result.token) {
                // Сохраняем токен для будущих запросов
                localStorage.setItem('auth_token', result.token);
                localStorage.setItem('user_data', JSON.stringify(result.user));

                console.log('✅ Authenticated with backend');

                // Обновляем состояние приложения
                if (window.App) {
                    window.App.state.user.isAuthenticated = true;
                    window.App.state.user.id = result.user.id;
                    window.App.state.user.name = result.user.first_name;
                    window.App.state.user.telegramId = result.user.username;
                }
            }
        } catch (error) {
            console.error('❌ Backend authentication error:', error);
        }
    },

    setupTheme: function() {
        const theme = this.tg.colorScheme || 'light';
        this.applyTheme(theme);
    },

    handleThemeChange: function() {
        const theme = this.tg.colorScheme || 'light';
        this.applyTheme(theme);
    },

    applyTheme: function(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    },

    handleViewportChange: function(event) {
        console.log('Viewport changed:', event);
        // Можно добавить адаптацию под разные размеры
    },

    // Метод для отправки данных в бэкенд
    sendToBackend: async function(endpoint, data) {
        const token = localStorage.getItem('auth_token');

        const response = await fetch(`https://ваш-бэкенд.com/api/${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                ...data,
                telegram_user_id: this.user?.id
            })
        });

        return await response.json();
    },

    // Метод для закрытия Mini App
    closeApp: function() {
        if (this.isTelegram && this.tg) {
            this.tg.close();
        }
    },

    // Метод для показа уведомления в Telegram
    showAlert: function(message) {
        if (this.isTelegram && this.tg) {
            this.tg.showAlert(message);
        } else {
            alert(message);
        }
    },

    // Метод для показа подтверждения
    showConfirm: function(message, callback) {
        if (this.isTelegram && this.tg) {
            this.tg.showConfirm(message, callback);
        } else {
            if (confirm(message)) {
                callback(true);
            }
        }
    }
};

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', function() {
    TelegramService.init();
});

// Экспорт для использования
window.TelegramService = TelegramService;