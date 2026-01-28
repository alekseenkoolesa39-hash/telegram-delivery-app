/**
 * LogiQuick - Telegram Delivery App
 * Основной файл приложения
 */

// Глобальные переменные приложения
const App = {
    // Конфигурация приложения
    config: {
        apiUrl: 'https://api.logiquick.com/v1', // URL бэкенда
        mapProvider: 'yandex', // yandex, google, osm
        currency: '₽',
        version: '1.0.0'
    },

    // Состояние приложения
    state: {
        // Пользователь
        user: {
            id: null,
            name: 'Гость',
            role: null, // 'customer' или 'driver'
            isAuthenticated: false,
            phone: null,
            telegramId: null
        },

        // Текущий экран
        currentScreen: 'roleScreen',

        // Данные заявки (для клиента)
        orderData: {
            step: 1,
            totalSteps: 5,
            data: {}
        },

        // Данные водителя
        driverData: {
            status: 'free', // free, busy, additional
            capacity: {
                weight: 3500, // кг
                pallets: 12,
                boxes: 48
            },
            currentLocation: null,
            currentOrder: null
        },

        // Данные профиля
        profile: null,

        // Настройки
        settings: {
            notifications: true,
            autoRefresh: true,
            darkMode: false
        }
    },

    // Инициализация приложения
    init: function() {
        console.log('🚀 LogiQuick App initializing...');

        // Инициализация Telegram Web App
        this.initTelegram();

        // Восстановление состояния из localStorage
        this.restoreState();

        // Настройка обработчиков событий
        this.setupEventListeners();

        // Проверка авторизации
        this.checkAuth();

        // Инициализация экранов
        this.initScreens();

        console.log('✅ App initialized successfully');

        // Симуляция загрузки данных
        setTimeout(() => {
            this.showNotification('Приложение готово к работе!', 'success');
        }, 1000);
    },

    // Инициализация Telegram Web App
    initTelegram: function() {
        if (window.Telegram && Telegram.WebApp) {
            console.log('📱 Telegram Web App detected');

            // Расширяем приложение на весь экран
            Telegram.WebApp.expand();

            // Устанавливаем тему
            document.body.classList.add('telegram-bg');

            // Получаем данные пользователя
            const user = Telegram.WebApp.initDataUnsafe?.user;
            if (user) {
                this.state.user.id = user.id;
                this.state.user.name = user.first_name || 'Пользователь';
                this.state.user.telegramId = user.username;
                this.updateUserName();
            }

            // Подписываемся на события
            Telegram.WebApp.onEvent('viewportChanged', this.handleViewportChange);
            Telegram.WebApp.onEvent('themeChanged', this.handleThemeChange);
        } else {
            console.log('ℹ️ Running in browser mode');
        }
    },

    // Восстановление состояния из localStorage
    restoreState: function() {
        try {
            const savedState = localStorage.getItem('logiquick_state');
            if (savedState) {
                const parsed = JSON.parse(savedState);

                // Восстанавливаем только безопасные поля
                this.state.user.name = parsed.user?.name || this.state.user.name;
                this.state.user.role = parsed.user?.role || this.state.user.role;
                this.state.settings = { ...this.state.settings, ...parsed.settings };

                console.log('🔄 State restored from localStorage');
            }
        } catch (error) {
            console.error('❌ Error restoring state:', error);
        }
    },

    // Сохранение состояния в localStorage
    saveState: function() {
        try {
            const stateToSave = {
                user: {
                    name: this.state.user.name,
                    role: this.state.user.role
                },
                settings: this.state.settings
            };

            localStorage.setItem('logiquick_state', JSON.stringify(stateToSave));
        } catch (error) {
            console.error('❌ Error saving state:', error);
        }
    },

    // Настройка обработчиков событий
    setupEventListeners: function() {
        // Обработчик изменения темы
        document.addEventListener('themeChanged', (e) => {
            this.handleThemeChange(e.detail);
        });

        // Обработчик выхода из приложения
        window.addEventListener('beforeunload', () => {
            this.saveState();
        });

        // Обработчик онлайн/офлайн
        window.addEventListener('online', () => {
            this.showNotification('Соединение восстановлено', 'success');
        });

        window.addEventListener('offline', () => {
            this.showNotification('Нет соединения с интернетом', 'warning');
        });
    },

    // Проверка авторизации
    checkAuth: function() {
        // В реальном приложении здесь будет запрос к бэкенду
        const token = localStorage.getItem('auth_token');

        if (token) {
            this.state.user.isAuthenticated = true;
            // Загружаем данные пользователя
            this.loadUserData();
        } else {
            // Показываем экран регистрации для новых пользователей
            this.checkFirstTimeUser();
        }
    },

    // Проверка первого входа
    checkFirstTimeUser: function() {
        const firstTime = !localStorage.getItem('first_visit');
        if (firstTime) {
            localStorage.setItem('first_visit', 'true');
            // Можно показать онбординг
        }
    },

    // Загрузка данных пользователя
    loadUserData: function() {
        // Симуляция загрузки данных
        setTimeout(() => {
            // В реальном приложении здесь будет API запрос
            this.state.user.name = 'Иван Иванов';
            this.state.user.phone = '+7 (999) 123-45-67';
            this.updateUserName();

            this.showNotification('Добро пожаловать, ' + this.state.user.name, 'success');
        }, 500);
    },

    // Инициализация экранов
    initScreens: function() {
        // Устанавливаем активный экран
        this.switchToScreen('roleScreen');

        // Инициализация прогресса для клиента
        this.updateCustomerProgress();
    },

    // Переключение между экранами
    switchToScreen: function(screenId) {
        // Сохраняем предыдущий экран
        const previousScreen = this.state.currentScreen;

        // Скрываем все экраны
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });

        // Показываем выбранный экран
        const targetScreen = document.getElementById(screenId);
        if (targetScreen) {
            targetScreen.classList.add('active');
            this.state.currentScreen = screenId;

            // Обновляем активную кнопку в нижней навигации
            this.updateBottomNav(screenId);

            // Вызываем обработчики при переключении экранов
            this.onScreenChange(screenId, previousScreen);

            console.log(`🔄 Switched to screen: ${screenId}`);
        } else {
            console.error(`❌ Screen not found: ${screenId}`);
        }
    },

    // Обновление нижней навигации
    updateBottomNav: function(screenId) {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        // Маппинг экранов на кнопки
        const screenToBtn = {
            'roleScreen': '.nav-btn:nth-child(1)',
            'customerScreen': '.nav-btn:nth-child(2)',
            'driverScreen': '.nav-btn:nth-child(3)',
            'profileScreen': '.nav-btn:nth-child(4)'
        };

        const btnSelector = screenToBtn[screenId];
        if (btnSelector) {
            const btn = document.querySelector(btnSelector);
            if (btn) btn.classList.add('active');
        }
    },

    // Обработчик смены экрана
    onScreenChange: function(newScreen, oldScreen) {
        // Обработка конкретных экранов
        switch (newScreen) {
            case 'customerScreen':
                // Инициализация формы клиента
                if (typeof initCustomerForm === 'function') {
                    initCustomerForm();
                }
                break;

            case 'driverScreen':
                // Инициализация экрана водителя
                if (typeof initDriverScreen === 'function') {
                    initDriverScreen();
                }
                // Загрузка доступных заказов
                this.loadAvailableOrders();
                break;

            case 'profileScreen':
                // Загрузка профиля
                this.loadProfile();
                break;
        }

        // Прокрутка вверх
        window.scrollTo(0, 0);

        // Отправка аналитики (в реальном приложении)
        // this.trackScreenView(newScreen);
    },

    // Загрузка доступных заказов для водителя
    loadAvailableOrders: function() {
        // Симуляция загрузки заказов
        const orders = [
            {
                id: 1,
                marketplace: 'wb',
                price: 3200,
                from: 'Москва',
                to: 'Коледино',
                pallets: 6,
                weight: 1800,
                loadTime: 'сегодня 14:00-16:00',
                distance: '12 км'
            },
            {
                id: 2,
                marketplace: 'ozon',
                price: 2800,
                from: 'Подольск',
                to: 'Алексин',
                boxes: 10,
                weight: 180,
                loadTime: 'завтра 09:00-11:00',
                distance: '25 км'
            },
            {
                id: 3,
                marketplace: 'yandex',
                price: 4100,
                from: 'Москва',
                to: 'Подольск',
                pallets: 4,
                weight: 1200,
                loadTime: 'срочно • в течение часа',
                distance: '8 км'
            }
        ];

        // Отображение заказов
        if (typeof renderOrders === 'function') {
            renderOrders(orders);
        }
    },

    // Загрузка профиля пользователя
    loadProfile: function() {
        const profileContainer = document.querySelector('.profile-container');
        if (!profileContainer) return;

        // Симуляция загрузки профиля
        const profile = this.getUserProfile();

        profileContainer.innerHTML = `
            <div class="profile-header">
                <div class="avatar-large">
                    <i class="fas fa-user-tie"></i>
                </div>
                <div class="profile-info">
                    <h3>${profile.name}</h3>
                    <p class="profile-role">${profile.role === 'customer' ? 'Клиент' : 'Водитель'}</p>
                    <div class="profile-stats">
                        <span class="stat">
                            <i class="fas fa-box"></i>
                            ${profile.stats.orders}
                        </span>
                        <span class="stat">
                            <i class="fas fa-star"></i>
                            ${profile.stats.rating}
                        </span>
                    </div>
                </div>
            </div>

            <div class="profile-details">
                <h4>Информация</h4>
                <div class="detail-section">
                    <div class="detail-row">
                        <i class="fas fa-phone"></i>
                        <span>${profile.phone || 'Не указан'}</span>
                    </div>
                    <div class="detail-row">
                        <i class="fab fa-telegram"></i>
                        <span>@${profile.telegram || 'Не указан'}</span>
                    </div>
                    <div class="detail-row">
                        <i class="fas fa-calendar-alt"></i>
                        <span>На сервисе с ${profile.joined}</span>
                    </div>
                </div>

                <h4>Настройки</h4>
                <div class="settings-section">
                    <div class="setting-item">
                        <span>Уведомления</span>
                        <label class="switch">
                            <input type="checkbox" ${this.state.settings.notifications ? 'checked' : ''}
                                   onchange="App.toggleSetting('notifications', this.checked)">
                            <span class="slider"></span>
                        </label>
                    </div>
                    <div class="setting-item">
                        <span>Автообновление</span>
                        <label class="switch">
                            <input type="checkbox" ${this.state.settings.autoRefresh ? 'checked' : ''}
                                   onchange="App.toggleSetting('autoRefresh', this.checked)">
                            <span class="slider"></span>
                        </label>
                    </div>
                </div>

                <button class="btn-secondary" onclick="App.logout()">
                    <i class="fas fa-sign-out-alt"></i> Выйти
                </button>
            </div>
        `;
    },

    // Получение профиля пользователя
    getUserProfile: function() {
        return {
            name: this.state.user.name,
            role: this.state.user.role || 'customer',
            phone: this.state.user.phone,
            telegram: this.state.user.telegramId,
            joined: '01.01.2024',
            stats: {
                orders: 24,
                rating: 4.8
            }
        };
    },

    // Обновление имени пользователя в интерфейсе
    updateUserName: function() {
        const userNameElement = document.getElementById('userName');
        if (userNameElement) {
            userNameElement.textContent = this.state.user.name;
        }
    },

    // Обновление прогресса для клиента
    updateCustomerProgress: function() {
        const progressFill = document.getElementById('customerProgress');
        const currentStep = document.getElementById('currentStep');

        if (progressFill && currentStep) {
            const progress = (this.state.orderData.step / this.state.orderData.totalSteps) * 100;
            progressFill.style.width = `${progress}%`;
            currentStep.textContent = `${this.state.orderData.step}/${this.state.orderData.totalSteps}`;
        }
    },

    // Показ уведомления
    showNotification: function(message, type = 'info') {
        // Удаляем предыдущие уведомления
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(n => n.remove());

        // Создаем уведомление
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;

        // Иконка в зависимости от типа
        let icon = 'info-circle';
        if (type === 'success') icon = 'check-circle';
        if (type === 'warning') icon = 'exclamation-triangle';
        if (type === 'error') icon = 'times-circle';

        notification.innerHTML = `
            <i class="fas fa-${icon}"></i>
            <span>${message}</span>
        `;

        // Добавляем в DOM
        document.body.appendChild(notification);

        // Автоматическое скрытие
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);

        // Анимация скрытия
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideOutRight {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    },

    // Переключение настроек
    toggleSetting: function(setting, value) {
        this.state.settings[setting] = value;
        this.saveState();

        // Применение настроек
        if (setting === 'darkMode') {
            document.body.classList.toggle('dark-mode', value);
        }

        this.showNotification('Настройки сохранены', 'success');
    },

    // Выход из аккаунта
    logout: function() {
        if (confirm('Вы уверены, что хотите выйти?')) {
            // Очистка данных
            localStorage.removeItem('auth_token');
            localStorage.removeItem('logiquick_state');

            // Сброс состояния
            this.state.user.isAuthenticated = false;
            this.state.user.name = 'Гость';
            this.state.user.role = null;

            // Обновление интерфейса
            this.updateUserName();
            this.switchToScreen('roleScreen');

            this.showNotification('Вы успешно вышли из аккаунта', 'success');
        }
    },

    // Обработчик изменения темы
    handleThemeChange: function(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    },

    // Обработчик изменения viewport
    handleViewportChange: function(event) {
        console.log('Viewport changed:', event);
    },

    // Переключение профиля
    toggleProfile: function() {
        if (this.state.currentScreen === 'profileScreen') {
            this.switchToScreen('roleScreen');
        } else {
            this.switchToScreen('profileScreen');
        }
    },

    // Установка роли пользователя
    setUserRole: function(role) {
        this.state.user.role = role;
        this.saveState();

        // Обновляем профиль
        if (this.state.user.role === 'driver') {
            this.showNotification('Режим водителя активирован', 'success');
        } else {
            this.showNotification('Режим клиента активирован', 'success');
        }
    },

    // Получение текущей локации
    getCurrentLocation: function() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Геолокация не поддерживается'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const location = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    };

                    this.state.driverData.currentLocation = location;
                    resolve(location);
                },
                (error) => {
                    reject(error);
                    this.showNotification('Не удалось получить геолокацию', 'error');
                },
                {
                    enableHighAccuracy: true,
                    timeout: 5000,
                    maximumAge: 0
                }
            );
        });
    },

    // Форматирование числа
    formatNumber: function(num) {
        return new Intl.NumberFormat('ru-RU').format(num);
    },

    // Форматирование даты
    formatDate: function(date) {
        return new Date(date).toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    },

    // Форматирование времени
    formatTime: function(date) {
        return new Date(date).toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Проверка подключения к интернету
    checkConnection: function() {
        return navigator.onLine;
    }
};

// Глобальные вспомогательные функции
function changePlaceCount(delta) {
    const countElement = document.getElementById('placeCount');
    if (!countElement) return;

    let count = parseInt(countElement.textContent) || 1;
    count += delta;

    if (count < 1) count = 1;
    if (count > 999) count = 999;

    countElement.textContent = count;

    // Обновление сводки
    updateOrderSummary();
}

function selectCargoType(type) {
    const labels = document.querySelectorAll('.radio-label');
    labels.forEach(label => {
        label.classList.remove('active');
        if (label.querySelector(`input[value="${type}"]`)) {
            label.classList.add('active');
        }
    });

    // Установка значения
    document.querySelector(`input[value="${type}"]`).checked = true;

    // Обновление сводки
    updateOrderSummary();
}

function selectMarketplace(mp) {
    const options = document.querySelectorAll('.mp-option');
    options.forEach(option => {
        option.classList.remove('active');
        if (option.getAttribute('onclick').includes(mp)) {
            option.classList.add('active');
        }
    });

    // Обновление списка складов в зависимости от маркетплейса
    updateWarehousesList(mp);
}

function selectPayment(type) {
    const options = document.querySelectorAll('.payment-option');
    options.forEach(option => {
        option.classList.remove('active');
        if (option.getAttribute('onclick').includes(type)) {
            option.classList.add('active');
        }
    });
}

function updateWarehousesList(marketplace) {
    const select = document.getElementById('warehouseSelect');
    if (!select) return;

    // В реальном приложении здесь будет загрузка складов по API
    let warehouses = [];

    switch (marketplace) {
        case 'wb':
            warehouses = [
                { value: 'koledino', label: 'Коледино (Москва)' },
                { value: 'ekb', label: 'Екатеринбург' },
                { value: 'kazan', label: 'Казань' },
                { value: 'spb', label: 'Санкт-Петербург' }
            ];
            break;
        case 'ozon':
            warehouses = [
                { value: 'podolsk', label: 'Подольск (Московская обл.)' },
                { value: 'aleksin', label: 'Алексин (Тульская обл.)' },
                { value: 'rostov', label: 'Ростов-на-Дону' }
            ];
            break;
        case 'yandex':
            warehouses = [
                { value: 'moscow', label: 'Москва (Логистический парк)' },
                { value: 'spb_ym', label: 'Санкт-Петербург (Яндекс)' }
            ];
            break;
    }

    // Обновление списка
    select.innerHTML = '<option value="">Выберите склад</option>';
    warehouses.forEach(wh => {
        const option = document.createElement('option');
        option.value = wh.value;
        option.textContent = wh.label;
        select.appendChild(option);
    });
}

function updateOrderSummary() {
    const count = parseInt(document.getElementById('placeCount').textContent) || 1;
    const weightPerItem = parseInt(document.getElementById('weightPerItem').value) || 10;
    const cargoType = document.querySelector('input[name="cargoType"]:checked').value;

    const totalWeight = count * weightPerItem;
    const totalVolume = cargoType === 'box' ? count * 0.096 : count * 1.728; // м³

    // Обновление элементов
    const totalWeightElement = document.getElementById('totalWeight');
    const totalVolumeElement = document.getElementById('totalVolume');

    if (totalWeightElement) {
        totalWeightElement.textContent = App.formatNumber(totalWeight) + ' кг';
    }

    if (totalVolumeElement) {
        totalVolumeElement.textContent = totalVolume.toFixed(1) + ' м³';
    }
}

// Инициализация приложения при загрузке
function initApp() {
    App.init();
}

// Глобальный доступ к App
window.App = App;

// Экспорт для использования в других модулях
export { App, changePlaceCount, selectCargoType, selectMarketplace, selectPayment };