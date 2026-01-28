/**
 * LogiQuick - Модуль водителя
 * Обработка логики работы водителя
 */

// Объект для работы с водителем
const DriverModule = {
    // Состояние водителя
    state: {
        status: 'free', // free, busy, additional
        profile: {
            name: 'Иван Петров',
            phone: '+7 (999) 123-45-67',
            telegram: '@ivan_driver',
            rating: 4.8,
            completedOrders: 127,
            experience: '2 года'
        },
        vehicle: {
            brand: 'Mercedes Sprinter',
            model: '316 CDI',
            year: 2022,
            licensePlate: 'А123БВ 777',
            capacity: {
                weight: 3500, // кг
                volume: 20, // м³
                pallets: 12,
                boxes: 48
            },
            features: ['гидроборт', 'рефрижератор', 'GPS']
        },
        location: {
            lat: 55.7558,
            lng: 37.6173,
            lastUpdate: null,
            isSharing: true
        },
        currentOrder: null,
        availableOrders: [],
        filters: {
            marketplace: 'all', // all, wb, ozon, yandex
            maxDistance: 50, // км
            minPrice: 1000,
            cargoType: 'all' // all, box, pallet
        },
        statistics: {
            dailyEarnings: 0,
            weeklyEarnings: 0,
            monthlyEarnings: 0,
            activeHours: 0
        }
    },

    // Инициализация модуля водителя
    init: function() {
        console.log('🚚 Driver module initializing...');

        // Установка роли пользователя
        App.setUserRole('driver');

        // Загрузка данных профиля
        this.loadProfile();

        // Инициализация геолокации
        this.initGeolocation();

        // Настройка обработчиков событий
        this.setupEventListeners();

        // Загрузка доступных заказов
        this.loadOrders();

        // Обновление статистики
        this.updateStatistics();

        // Обновление интерфейса
        this.updateUI();

        console.log('✅ Driver module initialized');

        // Показать уведомление
        App.showNotification('Режим водителя активирован', 'success');
    },

    // Загрузка профиля водителя
    loadProfile: function() {
        // В реальном приложении здесь будет запрос к API
        // Пока используем моковые данные

        // Сохранение в глобальное состояние
        App.state.driverData.profile = this.state.profile;
        App.state.driverData.vehicle = this.state.vehicle;
    },

    // Инициализация геолокации
    initGeolocation: function() {
        if (!navigator.geolocation) {
            console.warn('Геолокация не поддерживается браузером');
            return;
        }

        // Запрос текущего местоположения
        this.updateLocation();

        // Настройка периодического обновления
        setInterval(() => {
            if (this.state.location.isSharing) {
                this.updateLocation();
            }
        }, 30000); // Каждые 30 секунд

        // Настройка геофенсинга (симуляция)
        this.setupGeofencing();
    },

    // Обновление местоположения
    updateLocation: function() {
        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.state.location = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        lastUpdate: new Date().toISOString(),
                        isSharing: true
                    };

                    console.log('📍 Location updated:', this.state.location);

                    // Сохранение в глобальное состояние
                    App.state.driverData.currentLocation = this.state.location;

                    // Обновление отображения на карте (если есть)
                    this.updateMapPosition();

                    // Отправка на сервер (в реальном приложении)
                    // this.sendLocationToServer();

                    resolve(this.state.location);
                },
                (error) => {
                    console.error('❌ Error getting location:', error);

                    // Показать уведомление пользователю
                    if (error.code === error.PERMISSION_DENIED) {
                        App.showNotification('Разрешите доступ к геолокации для работы приложения', 'warning');
                    }

                    reject(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        });
    },

    // Настройка геофенсинга
    setupGeofencing: function() {
        // В реальном приложении здесь будет настройка геофенсов
        // для автоматического изменения статуса при приближении к точкам

        console.log('🗺️ Geofencing setup complete');
    },

    // Настройка обработчиков событий
    setupEventListeners: function() {
        // Обработчики кнопок статуса
        const statusButtons = document.querySelectorAll('.status-btn');
        statusButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const status = button.getAttribute('onclick')?.match(/'(\w+)'/)?.[1];
                if (status) {
                    this.setStatus(status);
                }
            });
        });

        // Обработчики фильтров
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const filterText = button.textContent.toLowerCase();
                this.applyFilter(filterText);
            });
        });

        // Обработчик обновления заказов
        const refreshButton = document.createElement('button');
        refreshButton.innerHTML = '<i class="fas fa-sync-alt"></i>';
        refreshButton.className = 'refresh-btn';
        refreshButton.addEventListener('click', () => this.loadOrders());

        // Добавляем кнопку обновления в интерфейс
        const sectionHeader = document.querySelector('.section-header');
        if (sectionHeader) {
            sectionHeader.appendChild(refreshButton);
        }

        // Обработчик изменения параметров догруза
        const capacityInputs = document.querySelectorAll('#additionalStatus input');
        capacityInputs.forEach(input => {
            input.addEventListener('input', () => {
                this.updateCapacityFromInputs();
            });
        });
    },

    // Установка статуса водителя
    setStatus: function(status) {
        // Проверка валидности статуса
        const validStatuses = ['free', 'busy', 'additional'];
        if (!validStatuses.includes(status)) {
            console.error('❌ Invalid status:', status);
            return;
        }

        // Сохранение предыдущего статуса
        const previousStatus = this.state.status;

        // Обновление состояния
        this.state.status = status;

        // Обновление глобального состояния
        App.state.driverData.status = status;

        // Обновление интерфейса
        this.updateStatusUI();

        // Отправка на сервер (в реальном приложении)
        // this.sendStatusToServer(status);

        // Логирование
        console.log(`🔄 Status changed: ${previousStatus} → ${status}`);

        // Показать уведомление
        const statusMessages = {
            'free': 'Вы теперь свободны и видимы всем клиентам',
            'busy': 'Вы заняты. Геолокация видна только вашему клиенту',
            'additional': 'Режим догруза активирован'
        };

        if (statusMessages[status]) {
            App.showNotification(statusMessages[status], 'success');
        }

        // Обработка специальной логики для каждого статуса
        this.handleStatusChange(status, previousStatus);
    },

    // Обработка смены статуса
    handleStatusChange: function(newStatus, oldStatus) {
        switch (newStatus) {
            case 'free':
                // Включение широковещательной передачи геолокации
                this.state.location.isSharing = true;
                break;

            case 'busy':
                // Ограничение видимости геолокации
                this.state.location.isSharing = false;
                break;

            case 'additional':
                // Показ формы для указания параметров догруза
                this.showAdditionalLoadForm();
                break;
        }

        // Обновление отображения на карте
        this.updateMapVisibility();
    },

    // Обновление UI статуса
    updateStatusUI: function() {
        // Обновление активной кнопки
        const statusButtons = document.querySelectorAll('.status-btn');
        statusButtons.forEach(button => {
            button.classList.remove('active');
            const buttonStatus = button.getAttribute('onclick')?.match(/'(\w+)'/)?.[1];
            if (buttonStatus === this.state.status) {
                button.classList.add('active');
            }
        });

        // Обновление отображения статуса
        const statusDisplay = document.querySelector('.status-display');
        if (statusDisplay) {
            statusDisplay.className = `status-display ${this.state.status}`;

            const icons = {
                'free': 'check-circle',
                'busy': 'box',
                'additional': 'plus-circle'
            };

            const texts = {
                'free': 'Свободен',
                'busy': 'Занят',
                'additional': 'Догруз'
            };

            statusDisplay.innerHTML = `
                <i class="fas fa-${icons[this.state.status]}"></i>
                <span>${texts[this.state.status]}</span>
            `;
        }

        // Обновление деталей статуса
        this.updateStatusDetails();
    },

    // Обновление деталей статуса
    updateStatusDetails: function() {
        const statusDetails = document.getElementById('statusDetails');
        if (!statusDetails) return;

        let detailsHTML = '';

        switch (this.state.status) {
            case 'free':
                detailsHTML = this.getFreeStatusDetails();
                break;

            case 'busy':
                detailsHTML = this.getBusyStatusDetails();
                break;

            case 'additional':
                detailsHTML = this.getAdditionalStatusDetails();
                break;
        }

        statusDetails.innerHTML = detailsHTML;

        // Добавляем обработчики событий для новых элементов
        this.setupDynamicEventListeners();
    },

    // Детали статуса "Свободен"
    getFreeStatusDetails: function() {
        return `
            <div class="capacity-info">
                <div class="capacity-item">
                    <i class="fas fa-weight-hanging"></i>
                    <div>
                        <strong>Доступно веса</strong>
                        <p>${App.formatNumber(this.state.vehicle.capacity.weight)} кг</p>
                    </div>
                </div>
                <div class="capacity-item">
                    <i class="fas fa-pallet"></i>
                    <div>
                        <strong>Свободных палет</strong>
                        <p>${this.state.vehicle.capacity.pallets} мест</p>
                    </div>
                </div>
                <div class="capacity-item">
                    <i class="fas fa-cube"></i>
                    <div>
                        <strong>Свободных коробок</strong>
                        <p>${this.state.vehicle.capacity.boxes} мест</p>
                    </div>
                </div>
            </div>

            <div class="location-info">
                <p><i class="fas fa-map-marker-alt"></i> Ваше местоположение видно всем клиентам</p>
                <button class="btn-secondary btn-small" onclick="DriverModule.updateLocation()">
                    <i class="fas fa-sync-alt"></i> Обновить геолокацию
                </button>
            </div>
        `;
    },

    // Детали статуса "Занят"
    getBusyStatusDetails: function() {
        const order = this.state.currentOrder || this.getMockCurrentOrder();

        return `
            <div class="current-order-details">
                <h4>Текущий заказ</h4>
                <div class="order-info">
                    <div class="order-route">
                        <i class="fas fa-arrow-down"></i>
                        <span>${order.from}</span>
                    </div>
                    <div class="order-route">
                        <i class="fas fa-arrow-up"></i>
                        <span>${order.to}</span>
                    </div>
                </div>

                <div class="order-stats">
                    <div class="stat">
                        <i class="fas fa-box"></i>
                        <span>${order.pallets || order.boxes} ${order.pallets ? 'палет' : 'коробок'}</span>
                    </div>
                    <div class="stat">
                        <i class="fas fa-weight-hanging"></i>
                        <span>${App.formatNumber(order.weight)} кг</span>
                    </div>
                    <div class="stat">
                        <i class="fas fa-money-bill-wave"></i>
                        <span>${App.formatNumber(order.price)} ₽</span>
                    </div>
                </div>

                <div class="order-timeline">
                    <div class="timeline-item ${order.status === 'loading' ? 'active' : ''}">
                        <div class="timeline-dot"></div>
                        <span>Погрузка</span>
                    </div>
                    <div class="timeline-item ${order.status === 'transit' ? 'active' : ''}">
                        <div class="timeline-dot"></div>
                        <span>В пути</span>
                    </div>
                    <div class="timeline-item ${order.status === 'unloading' ? 'active' : ''}">
                        <div class="timeline-dot"></div>
                        <span>Выгрузка</span>
                    </div>
                </div>

                <button class="btn-primary" onclick="DriverModule.completeOrder()">
                    <i class="fas fa-check-circle"></i> Завершить заказ
                </button>
            </div>
        `;
    },

    // Детали статуса "Догруз"
    getAdditionalStatusDetails: function() {
        return `
            <div class="additional-load-form">
                <div class="form-group">
                    <label>Направление для догруза</label>
                    <select id="additionalDirection" class="select-field">
                        <option value="wb">Wildberries</option>
                        <option value="ozon">OZON</option>
                        <option value="yandex">Яндекс Маркет</option>
                        <option value="any">Любое направление</option>
                    </select>
                </div>

                <div class="capacity-inputs">
                    <div class="input-group">
                        <label>Свободно палет</label>
                        <input type="number" id="freePallets" value="${this.state.vehicle.capacity.pallets}"
                               min="0" max="${this.state.vehicle.capacity.pallets}" class="input-field">
                    </div>

                    <div class="input-group">
                        <label>Свободно коробок</label>
                        <input type="number" id="freeBoxes" value="${this.state.vehicle.capacity.boxes}"
                               min="0" max="${this.state.vehicle.capacity.boxes}" class="input-field">
                    </div>

                    <div class="input-group">
                        <label>Свободный вес (кг)</label>
                        <input type="number" id="freeWeight" value="${this.state.vehicle.capacity.weight}"
                               min="0" max="${this.state.vehicle.capacity.weight}" class="input-field">
                    </div>
                </div>

                <button class="btn-primary" onclick="DriverModule.saveAdditionalLoad()">
                    <i class="fas fa-save"></i> Сохранить параметры
                </button>

                <div class="additional-load-info">
                    <p><i class="fas fa-info-circle"></i> Вам будут показываться только заказы,
                    которые помещаются в указанные параметры</p>
                </div>
            </div>
        `;
    },

    // Показать форму догруза
    showAdditionalLoadForm: function() {
        // Форма уже отображается в getAdditionalStatusDetails()
    },

    // Сохранение параметров догруза
    saveAdditionalLoad: function() {
        const direction = document.getElementById('additionalDirection')?.value;
        const freePallets = parseInt(document.getElementById('freePallets')?.value) || 0;
        const freeBoxes = parseInt(document.getElementById('freeBoxes')?.value) || 0;
        const freeWeight = parseInt(document.getElementById('freeWeight')?.value) || 0;

        // Обновление фильтров
        this.state.filters = {
            ...this.state.filters,
            marketplace: direction === 'any' ? 'all' : direction,
            maxDistance: 30, // Уменьшаем радиус поиска для догруза
            minPrice: 500, // Минимальная цена для догруза
            cargoType: 'all'
        };

        // Обновление доступной вместимости
        this.state.vehicle.capacity = {
            ...this.state.vehicle.capacity,
            availablePallets: freePallets,
            availableBoxes: freeBoxes,
            availableWeight: freeWeight
        };

        // Перезагрузка заказов с учетом новых фильтров
        this.loadOrders();

        App.showNotification('Параметры догруза сохранены', 'success');
    },

    // Обновление вместимости из полей ввода
    updateCapacityFromInputs: function() {
        // В реальном приложении здесь будет валидация и обновление состояния
    },

    // Настройка динамических обработчиков событий
    setupDynamicEventListeners: function() {
        // Обработчики для динамически созданных элементов
        const additionalDirection = document.getElementById('additionalDirection');
        if (additionalDirection) {
            additionalDirection.addEventListener('change', () => {
                this.state.filters.marketplace = additionalDirection.value;
            });
        }
    },

    // Загрузка доступных заказов
    loadOrders: function() {
        console.log('📦 Loading available orders...');

        // Показать индикатор загрузки
        this.showLoading(true);

        // Симуляция загрузки с сервера
        setTimeout(() => {
            // Моковые данные заказов
            const mockOrders = this.getMockOrders();

            // Фильтрация заказов
            const filteredOrders = this.filterOrders(mockOrders);

            // Обновление состояния
            this.state.availableOrders = filteredOrders;

            // Обновление интерфейса
            this.renderOrders(filteredOrders);

            // Скрыть индикатор загрузки
            this.showLoading(false);

            console.log(`✅ Loaded ${filteredOrders.length} orders`);
        }, 1000);
    },

    // Получение моковых заказов
    getMockOrders: function() {
        return [
            {
                id: 1,
                marketplace: 'wb',
                price: 3200,
                from: 'Москва, бизнес-центр "Сити"',
                to: 'Коледино',
                pallets: 6,
                weight: 1800,
                loadTime: 'сегодня 14:00-16:00',
                distance: '12 км',
                urgency: 'normal',
                contact: '+7 (999) 111-22-33'
            },
            {
                id: 2,
                marketplace: 'ozon',
                price: 2800,
                from: 'Подольск, складской комплекс',
                to: 'Алексин',
                boxes: 10,
                weight: 180,
                loadTime: 'завтра 09:00-11:00',
                distance: '25 км',
                urgency: 'normal',
                contact: '@ozon_client'
            },
            {
                id: 3,
                marketplace: 'yandex',
                price: 4100,
                from: 'Москва, ТЦ "Европейский"',
                to: 'Подольск',
                pallets: 4,
                weight: 1200,
                loadTime: 'срочно • в течение часа',
                distance: '8 км',
                urgency: 'high',
                contact: '+7 (999) 444-55-66'
            },
            {
                id: 4,
                marketplace: 'wb',
                price: 5200,
                from: 'Москва, МКАД 45 км',
                to: 'Екатеринбург',
                pallets: 8,
                weight: 2400,
                loadTime: 'завтра 08:00-12:00',
                distance: '1400 км',
                urgency: 'normal',
                contact: '+7 (999) 777-88-99'
            },
            {
                id: 5,
                marketplace: 'ozon',
                price: 1900,
                from: 'Москва, ул. Ленина, 15',
                to: 'Подольск',
                boxes: 15,
                weight: 300,
                loadTime: 'сегодня 18:00-20:00',
                distance: '5 км',
                urgency: 'normal',
                contact: '@evening_delivery'
            }
        ];
    },

    // Фильтрация заказов
    filterOrders: function(orders) {
        return orders.filter(order => {
            // Фильтр по маркетплейсу
            if (this.state.filters.marketplace !== 'all' &&
                order.marketplace !== this.state.filters.marketplace) {
                return false;
            }

            // Фильтр по расстоянию
            if (order.distance > this.state.filters.maxDistance) {
                return false;
            }

            // Фильтр по минимальной цене
            if (order.price < this.state.filters.minPrice) {
                return false;
            }

            // Фильтр по типу груза (если указан)
            if (this.state.filters.cargoType !== 'all') {
                if (this.state.filters.cargoType === 'box' && !order.boxes) return false;
                if (this.state.filters.cargoType === 'pallet' && !order.pallets) return false;
            }

            // Проверка вместимости для режима догруза
            if (this.state.status === 'additional') {
                const vehicle = this.state.vehicle.capacity;

                if (order.pallets && order.pallets > (vehicle.availablePallets || vehicle.pallets)) {
                    return false;
                }

                if (order.boxes && order.boxes > (vehicle.availableBoxes || vehicle.boxes)) {
                    return false;
                }

                if (order.weight > (vehicle.availableWeight || vehicle.weight)) {
                    return false;
                }
            }

            return true;
        });
    },

    // Применение фильтра
    applyFilter: function(filterType) {
        // Обновление активной кнопки фильтра
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(button => {
            button.classList.remove('active');
            if (button.textContent.toLowerCase() === filterType) {
                button.classList.add('active');
            }
        });

        // Обновление фильтров в состоянии
        switch (filterType) {
            case 'все':
                this.state.filters.marketplace = 'all';
                break;
            case 'рядом':
                this.state.filters.maxDistance = 20;
                break;
            case 'выгодные':
                this.state.filters.minPrice = 2000;
                break;
        }

        // Перезагрузка заказов с новыми фильтрами
        this.loadOrders();
    },

    // Отображение заказов
    renderOrders: function(orders) {
        const ordersList = document.getElementById('ordersList');
        if (!ordersList) return;

        if (orders.length === 0) {
            ordersList.innerHTML = `
                <div class="no-orders">
                    <i class="fas fa-box-open"></i>
                    <h4>Нет доступных заказов</h4>
                    <p>Попробуйте изменить фильтры или подождите немного</p>
                    <button class="btn-secondary" onclick="DriverModule.loadOrders()">
                        <i class="fas fa-sync-alt"></i> Обновить
                    </button>
                </div>
            `;
            return;
        }

        let ordersHTML = '';

        orders.forEach(order => {
            const marketplaceBadges = {
                'wb': { class: 'wb', text: 'WB' },
                'ozon': { class: 'ozon', text: 'OZ' },
                'yandex': { class: 'yandex', text: 'ЯМ' }
            };

            const badge = marketplaceBadges[order.marketplace] || { class: 'default', text: '??' };

            ordersHTML += `
                <div class="order-item" data-order-id="${order.id}">
                    <div class="order-header">
                        <div class="order-mp">
                            <div class="mp-badge ${badge.class}">${badge.text}</div>
                            <div>
                                <h4>${order.from.split(',')[0]}</h4>
                                <small>→ ${order.to}</small>
                            </div>
                        </div>
                        <div class="order-price">${App.formatNumber(order.price)} ₽</div>
                    </div>

                    <div class="order-details">
                        <p>
                            <i class="fas fa-${order.pallets ? 'pallet' : 'cube'}"></i>
                            ${order.pallets || order.boxes} ${order.pallets ? 'палет' : 'коробок'} •
                            ${App.formatNumber(order.weight)} кг
                        </p>
                        <p>
                            <i class="fas fa-clock"></i>
                            ${order.loadTime}
                            ${order.urgency === 'high' ? '<span class="urgent-badge">Срочно</span>' : ''}
                        </p>
                        <p>
                            <i class="fas fa-road"></i>
                            ${order.distance}
                        </p>
                    </div>

                    <div class="order-footer">
                        <div class="distance-badge">
                            <i class="fas fa-map-marker-alt"></i> ${order.distance}
                        </div>
                        <button class="btn-primary btn-small"
                                onclick="DriverModule.acceptOrder(${order.id})">
                            <i class="fas fa-check"></i> Взять заказ
                        </button>
                    </div>
                </div>
            `;
        });

        ordersList.innerHTML = ordersHTML;

        // Добавляем обработчики для карточек заказов
        this.setupOrderCardListeners();
    },

    // Настройка обработчиков для карточек заказов
    setupOrderCardListeners: function() {
        const orderCards = document.querySelectorAll('.order-item');
        orderCards.forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    const orderId = card.dataset.orderId;
                    this.showOrderDetails(orderId);
                }
            });
        });
    },

    // Показать детали заказа
    showOrderDetails: function(orderId) {
        const order = this.state.availableOrders.find(o => o.id == orderId);
        if (!order) return;

        const detailsHTML = `
            <div class="order-details-modal">
                <div class="modal-header">
                    <h3>Детали заказа #${orderId}</h3>
                    <button class="close-modal" onclick="this.closest('.order-details-modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div class="modal-content">
                    <div class="order-info-section">
                        <h4>Маршрут</h4>
                        <div class="route-details">
                            <div class="route-point">
                                <i class="fas fa-arrow-down"></i>
                                <div>
                                    <strong>Погрузка</strong>
                                    <p>${order.from}</p>
                                </div>
                            </div>
                            <div class="route-point">
                                <i class="fas fa-arrow-up"></i>
                                <div>
                                    <strong>Выгрузка</strong>
                                    <p>${order.to}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="order-info-section">
                        <h4>Груз</h4>
                        <div class="cargo-details">
                            <div class="cargo-stat">
                                <i class="fas fa-${order.pallets ? 'pallet' : 'cube'}"></i>
                                <span>${order.pallets || order.boxes} ${order.pallets ? 'палет' : 'коробок'}</span>
                            </div>
                            <div class="cargo-stat">
                                <i class="fas fa-weight-hanging"></i>
                                <span>${App.formatNumber(order.weight)} кг</span>
                            </div>
                            <div class="cargo-stat">
                                <i class="fas fa-cube"></i>
                                <span>${order.pallets ? Math.round(order.weight / 300 * 1.728) : order.boxes * 0.096} м³</span>
                            </div>
                        </div>
                    </div>

                    <div class="order-info-section">
                        <h4>Время</h4>
                        <p><i class="fas fa-clock"></i> ${order.loadTime}</p>
                        ${order.urgency === 'high' ?
                            '<p class="urgent-note"><i class="fas fa-exclamation-triangle"></i> Срочный заказ</p>' : ''}
                    </div>

                    <div class="order-info-section">
                        <h4>Контакт клиента</h4>
                        <p><i class="fas fa-phone"></i> ${order.contact}</p>
                    </div>

                    <div class="order-info-section">
                        <h4>Стоимость</h4>
                        <div class="price-breakdown">
                            <p>Доставка: <strong>${App.formatNumber(order.price)} ₽</strong></p>
                            <p>Предоплата: <strong>${App.formatNumber(Math.round(order.price * 0.3))} ₽</strong></p>
                            <p class="total-price">Итого к выплате: <strong>${App.formatNumber(order.price)} ₽</strong></p>
                        </div>
                    </div>
                </div>

                <div class="modal-actions">
                    <button class="btn-secondary" onclick="this.closest('.order-details-modal').remove()">
                        Отмена
                    </button>
                    <button class="btn-primary" onclick="DriverModule.acceptOrder(${orderId});
                            this.closest('.order-details-modal').remove()">
                        <i class="fas fa-check"></i> Принять заказ
                    </button>
                </div>
            </div>
        `;

        // Добавляем модальное окно в DOM
        const modalContainer = document.createElement('div');
        modalContainer.className = 'modal-container';
        modalContainer.innerHTML = detailsHTML;
        document.body.appendChild(modalContainer);

        // Добавляем стили для модального окна
        this.addModalStyles();
    },

    // Добавление стилей для модального окна
    addModalStyles: function() {
        if (document.getElementById('modal-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'modal-styles';
        styles.textContent = `
            .modal-container {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 1000;
                padding: 20px;
            }

            .order-details-modal {
                background: white;
                border-radius: 12px;
                max-width: 500px;
                width: 100%;
                max-height: 90vh;
                overflow-y: auto;
                animation: fadeIn 0.3s ease;
            }

            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 20px;
                border-bottom: 1px solid #e9ecef;
            }

            .close-modal {
                background: none;
                border: none;
                font-size: 1.5rem;
                cursor: pointer;
                color: #6c757d;
            }

            .modal-content {
                padding: 20px;
            }

            .order-info-section {
                margin-bottom: 25px;
            }

            .order-info-section h4 {
                margin-bottom: 10px;
                color: #212529;
            }

            .route-details {
                display: flex;
                flex-direction: column;
                gap: 15px;
            }

            .route-point {
                display: flex;
                align-items: center;
                gap: 10px;
            }

            .route-point i {
                color: #4361ee;
            }

            .cargo-details {
                display: flex;
                gap: 20px;
            }

            .cargo-stat {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 10px 15px;
                background: #f8f9fa;
                border-radius: 8px;
            }

            .urgent-note {
                color: #ef476f;
                font-weight: 600;
            }

            .price-breakdown {
                background: #f8f9fa;
                padding: 15px;
                border-radius: 8px;
            }

            .total-price {
                font-size: 1.2rem;
                color: #06d6a0;
                margin-top: 10px;
                padding-top: 10px;
                border-top: 1px solid #dee2e6;
            }

            .modal-actions {
                display: flex;
                gap: 10px;
                padding: 20px;
                border-top: 1px solid #e9ecef;
            }

            .modal-actions button {
                flex: 1;
            }
        `;

        document.head.appendChild(styles);
    },

    // Принятие заказа
    acceptOrder: function(orderId) {
        const order = this.state.availableOrders.find(o => o.id == orderId);
        if (!order) {
            App.showNotification('Заказ не найден', 'error');
            return;
        }

        // Проверка, свободен ли водитель
        if (this.state.status === 'busy' && this.state.currentOrder) {
            App.showNotification('Вы уже выполняете заказ. Завершите его прежде чем брать новый.', 'warning');
            return;
        }

        // Подтверждение принятия заказа
        if (confirm(`Принять заказ #${orderId} за ${App.formatNumber(order.price)} ₽?`)) {
            // Обновление состояния
            this.state.currentOrder = {
                ...order,
                acceptedAt: new Date().toISOString(),
                status: 'loading'
            };

            // Удаление заказа из списка доступных
            this.state.availableOrders = this.state.availableOrders.filter(o => o.id != orderId);

            // Смена статуса на "Занят"
            this.setStatus('busy');

            // Обновление интерфейса
            this.renderOrders(this.state.availableOrders);

            // Показать уведомление
            App.showNotification(`Заказ