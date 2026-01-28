/**
 * LogiQuick - Модуль клиента
 * Обработка логики создания заявок
 */

// Объект для работы с заявками клиента
const CustomerModule = {
    // Текущее состояние формы
    formState: {
        currentStep: 1,
        totalSteps: 5,
        data: {
            location: null,
            cargo: {
                count: 1,
                type: 'box',
                weightPerItem: 10,
                totalWeight: 10,
                totalVolume: 0.096
            },
            schedule: {
                loadDate: '',
                loadTimeFrom: '08:00',
                loadTimeTo: '10:00',
                unloadDate: '',
                unloadTimeFrom: '08:00',
                unloadTimeTo: '10:00'
            },
            direction: {
                marketplace: 'wb',
                warehouse: '',
                contact: '',
                contactType: 'phone'
            },
            payment: {
                type: 'card',
                services: []
            },
            price: {
                base: 2500,
                services: 0,
                total: 2500
            }
        },
        isValid: false
    },

    // Инициализация формы клиента
    init: function() {
        console.log('📝 Customer module initializing...');

        // Установка дат по умолчанию
        this.setDefaultDates();

        // Инициализация полей формы
        this.initFormFields();

        // Настройка валидации
        this.setupValidation();

        // Настройка обработчиков событий
        this.setupEventListeners();

        // Обновление сводки
        this.updateSummary();

        console.log('✅ Customer module initialized');
    },

    // Установка дат по умолчанию
    setDefaultDates: function() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Форматирование дат для input[type="date"]
        const formatDate = (date) => {
            return date.toISOString().split('T')[0];
        };

        // Установка значений по умолчанию
        this.formState.data.schedule.loadDate = formatDate(today);
        this.formState.data.schedule.unloadDate = formatDate(tomorrow);

        // Обновление полей ввода
        const loadDateInput = document.getElementById('loadDate');
        const unloadDateInput = document.getElementById('unloadDate');

        if (loadDateInput) {
            loadDateInput.value = this.formState.data.schedule.loadDate;
            loadDateInput.min = formatDate(today);
        }

        if (unloadDateInput) {
            unloadDateInput.value = this.formState.data.schedule.unloadDate;
            unloadDateInput.min = formatDate(today);
        }
    },

    // Инициализация полей формы
    initFormFields: function() {
        // Вес одного места
        const weightInput = document.getElementById('weightPerItem');
        if (weightInput) {
            weightInput.value = this.formState.data.cargo.weightPerItem;
            weightInput.addEventListener('input', (e) => {
                this.formState.data.cargo.weightPerItem = parseInt(e.target.value) || 10;
                this.updateCargoCalculations();
                this.updateSummary();
            });
        }

        // Дата погрузки
        const loadDateInput = document.getElementById('loadDate');
        if (loadDateInput) {
            loadDateInput.addEventListener('change', (e) => {
                this.formState.data.schedule.loadDate = e.target.value;
                this.validateStep(3);
            });
        }

        // Дата выгрузки
        const unloadDateInput = document.getElementById('unloadDate');
        if (unloadDateInput) {
            unloadDateInput.addEventListener('change', (e) => {
                this.formState.data.schedule.unloadDate = e.target.value;
                this.validateStep(3);
            });
        }

        // Время погрузки
        const loadTimeFrom = document.getElementById('loadTimeFrom');
        const loadTimeTo = document.getElementById('loadTimeTo');

        if (loadTimeFrom && loadTimeTo) {
            loadTimeFrom.value = this.formState.data.schedule.loadTimeFrom;
            loadTimeTo.value = this.formState.data.schedule.loadTimeTo;

            loadTimeFrom.addEventListener('change', (e) => {
                this.formState.data.schedule.loadTimeFrom = e.target.value;
            });

            loadTimeTo.addEventListener('change', (e) => {
                this.formState.data.schedule.loadTimeTo = e.target.value;
            });
        }

        // Время выгрузки
        const unloadTimeFrom = document.getElementById('unloadTimeFrom');
        const unloadTimeTo = document.getElementById('unloadTimeTo');

        if (unloadTimeFrom && unloadTimeTo) {
            unloadTimeFrom.value = this.formState.data.schedule.unloadTimeFrom;
            unloadTimeTo.value = this.formState.data.schedule.unloadTimeTo;

            unloadTimeFrom.addEventListener('change', (e) => {
                this.formState.data.schedule.unloadTimeFrom = e.target.value;
            });

            unloadTimeTo.addEventListener('change', (e) => {
                this.formState.data.schedule.unloadTimeTo = e.target.value;
            });
        }

        // Выбор склада
        const warehouseSelect = document.getElementById('warehouseSelect');
        if (warehouseSelect) {
            warehouseSelect.addEventListener('change', (e) => {
                this.formState.data.direction.warehouse = e.target.value;
                this.validateStep(4);
                this.calculatePrice();
            });
        }

        // Контакт
        const contactInput = document.getElementById('contactValue');
        if (contactInput) {
            contactInput.addEventListener('input', (e) => {
                this.formState.data.direction.contact = e.target.value;
                this.validateStep(4);
            });
        }

        // Дополнительные услуги
        const serviceCheckboxes = document.querySelectorAll('.service-checkbox');
        serviceCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.updateServices(e.target);
                this.calculatePrice();
            });
        });
    },

    // Настройка обработчиков событий
    setupEventListeners: function() {
        // Обработка изменения типа груза
        const cargoTypeInputs = document.querySelectorAll('input[name="cargoType"]');
        cargoTypeInputs.forEach(input => {
            input.addEventListener('change', (e) => {
                this.formState.data.cargo.type = e.target.value;
                this.updateCargoCalculations();
                this.updateSummary();
                this.calculatePrice();
            });
        });

        // Обработка поиска адреса
        const addressInput = document.getElementById('loadAddress');
        if (addressInput) {
            // Дебаунс для поиска адресов
            let timeout;
            addressInput.addEventListener('input', (e) => {
                clearTimeout(timeout);
                timeout = setTimeout(() => {
                    this.searchAddress(e.target.value);
                }, 500);
            });
        }
    },

    // Настройка валидации
    setupValidation: function() {
        // Валидация на каждом шаге
        const validateStepFunctions = {
            1: this.validateStep1.bind(this),
            2: this.validateStep2.bind(this),
            3: this.validateStep3.bind(this),
            4: this.validateStep4.bind(this),
            5: this.validateStep5.bind(this)
        };

        // Добавляем валидацию при изменении полей
        document.addEventListener('input', () => {
            const currentStep = this.formState.currentStep;
            if (validateStepFunctions[currentStep]) {
                validateStepFunctions[currentStep]();
            }
        });
    },

    // Валидация шага 1 (локация)
    validateStep1: function() {
        const address = document.getElementById('loadAddress')?.value;
        this.formState.isValid = !!address && address.length > 5;
        return this.formState.isValid;
    },

    // Валидация шага 2 (груз)
    validateStep2: function() {
        const weight = this.formState.data.cargo.weightPerItem;
        const count = this.formState.data.cargo.count;

        this.formState.isValid = weight > 0 && weight <= 300 && count > 0;
        return this.formState.isValid;
    },

    // Валидация шага 3 (время)
    validateStep3: function() {
        const { loadDate, unloadDate } = this.formState.data.schedule;

        // Проверка, что дата выгрузки не раньше даты погрузки
        if (loadDate && unloadDate) {
            const load = new Date(loadDate);
            const unload = new Date(unloadDate);
            this.formState.isValid = unload >= load;
        } else {
            this.formState.isValid = false;
        }

        return this.formState.isValid;
    },

    // Валидация шага 4 (направление)
    validateStep4: function() {
        const { marketplace, warehouse, contact } = this.formState.data.direction;

        this.formState.isValid = !!marketplace && !!warehouse && !!contact && contact.length > 5;
        return this.formState.isValid;
    },

    // Валидация шага 5 (оплата)
    validateStep5: function() {
        // Всегда валидно, так как есть значения по умолчанию
        this.formState.isValid = true;
        return this.formState.isValid;
    },

    // Переход к следующему шагу
    nextStep: function() {
        // Валидация текущего шага
        if (!this.validateCurrentStep()) {
            App.showNotification('Пожалуйста, заполните все обязательные поля', 'warning');
            return;
        }

        // Сохранение данных текущего шага
        this.saveCurrentStepData();

        // Переход к следующему шагу
        if (this.formState.currentStep < this.formState.totalSteps) {
            this.formState.currentStep++;
            this.showStep(this.formState.currentStep);
            this.updateProgress();
            this.updateNavigationButtons();
        }
    },

    // Переход к предыдущему шагу
    prevStep: function() {
        if (this.formState.currentStep > 1) {
            this.formState.currentStep--;
            this.showStep(this.formState.currentStep);
            this.updateProgress();
            this.updateNavigationButtons();
        }
    },

    // Показ конкретного шага
    showStep: function(stepNumber) {
        // Скрываем все шаги
        document.querySelectorAll('.form-step').forEach(step => {
            step.classList.remove('active');
        });

        // Показываем нужный шаг
        const stepElement = document.getElementById(`step${stepNumber}`);
        if (stepElement) {
            stepElement.classList.add('active');

            // Прокрутка к началу шага
            stepElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    },

    // Валидация текущего шага
    validateCurrentStep: function() {
        const validators = {
            1: () => this.validateStep1(),
            2: () => this.validateStep2(),
            3: () => this.validateStep3(),
            4: () => this.validateStep4(),
            5: () => this.validateStep5()
        };

        const validator = validators[this.formState.currentStep];
        return validator ? validator() : false;
    },

    // Сохранение данных текущего шага
    saveCurrentStepData: function() {
        switch (this.formState.currentStep) {
            case 1:
                this.saveStep1Data();
                break;
            case 2:
                this.saveStep2Data();
                break;
            case 3:
                this.saveStep3Data();
                break;
            case 4:
                this.saveStep4Data();
                break;
            case 5:
                this.saveStep5Data();
                break;
        }

        // Сохранение в глобальное состояние
        App.state.orderData.data = { ...this.formState.data };
        App.state.orderData.step = this.formState.currentStep;
    },

    // Сохранение данных шага 1
    saveStep1Data: function() {
        const addressInput = document.getElementById('loadAddress');
        if (addressInput) {
            this.formState.data.location = {
                address: addressInput.value,
                coordinates: null // В реальном приложении будут координаты из карты
            };
        }
    },

    // Сохранение данных шага 2
    saveStep2Data: function() {
        const countElement = document.getElementById('placeCount');
        const weightInput = document.getElementById('weightPerItem');
        const cargoType = document.querySelector('input[name="cargoType"]:checked');

        this.formState.data.cargo = {
            count: parseInt(countElement?.textContent) || 1,
            type: cargoType?.value || 'box',
            weightPerItem: parseInt(weightInput?.value) || 10
        };

        this.updateCargoCalculations();
    },

    // Сохранение данных шага 3
    saveStep3Data: function() {
        // Данные уже сохраняются в обработчиках событий
    },

    // Сохранение данных шага 4
    saveStep4Data: function() {
        const warehouseSelect = document.getElementById('warehouseSelect');
        const contactInput = document.getElementById('contactValue');

        this.formState.data.direction = {
            marketplace: this.formState.data.direction.marketplace,
            warehouse: warehouseSelect?.value || '',
            contact: contactInput?.value || '',
            contactType: 'phone'
        };
    },

    // Сохранение данных шага 5
    saveStep5Data: function() {
        // Данные уже сохраняются в обработчиках событий
    },

    // Обновление прогресса
    updateProgress: function() {
        const progressFill = document.getElementById('customerProgress');
        const currentStep = document.getElementById('currentStep');

        if (progressFill && currentStep) {
            const progress = (this.formState.currentStep / this.formState.totalSteps) * 100;
            progressFill.style.width = `${progress}%`;
            currentStep.textContent = `${this.formState.currentStep}/${this.formState.totalSteps}`;
        }

        // Обновление в глобальном состоянии
        App.state.orderData.step = this.formState.currentStep;
        App.updateCustomerProgress();
    },

    // Обновление навигационных кнопок
    updateNavigationButtons: function() {
        // В этом приложении кнопки навигации статичны,
        // но здесь можно добавить логику изменения текста/стилей кнопок
    },

    // Обновление расчетов груза
    updateCargoCalculations: function() {
        const { count, type, weightPerItem } = this.formState.data.cargo;

        // Расчет общего веса
        const totalWeight = count * weightPerItem;

        // Расчет объема
        const boxVolume = 0.096; // м³ (0.6*0.4*0.4)
        const palletVolume = 1.728; // м³ (1.2*0.8*1.8)
        const itemVolume = type === 'box' ? boxVolume : palletVolume;
        const totalVolume = count * itemVolume;

        this.formState.data.cargo.totalWeight = totalWeight;
        this.formState.data.cargo.totalVolume = totalVolume;
    },

    // Обновление сводки
    updateSummary: function() {
        this.updateCargoCalculations();

        // Обновление элементов интерфейса
        const totalWeightElement = document.getElementById('totalWeight');
        const totalVolumeElement = document.getElementById('totalVolume');

        if (totalWeightElement) {
            totalWeightElement.textContent =
                App.formatNumber(this.formState.data.cargo.totalWeight) + ' кг';
        }

        if (totalVolumeElement) {
            totalVolumeElement.textContent =
                this.formState.data.cargo.totalVolume.toFixed(1) + ' м³';
        }
    },

    // Расчет стоимости
    calculatePrice: function() {
        let basePrice = 2500; // Базовая цена

        // Коэффициенты в зависимости от параметров
        const { cargo, direction } = this.formState.data;

        // Зависимость от веса
        if (cargo.totalWeight > 1000) basePrice *= 1.5;
        else if (cargo.totalWeight > 500) basePrice *= 1.2;

        // Зависимость от типа груза
        if (cargo.type === 'pallet') basePrice *= 1.3;

        // Зависимость от расстояния (симуляция)
        if (direction.warehouse.includes('ekb') || direction.warehouse.includes('kazan')) {
            basePrice *= 2.5;
        } else if (direction.warehouse.includes('spb')) {
            basePrice *= 1.8;
        }

        // Расчет стоимости доп. услуг
        let servicesTotal = 0;
        this.formState.data.payment.services.forEach(service => {
            switch (service) {
                case 'insurance':
                    servicesTotal += 500;
                    break;
                case 'express':
                    servicesTotal += 1200;
                    break;
                case 'loadingHelp':
                    servicesTotal += 800;
                    break;
                case 'waiting':
                    servicesTotal += 300; // за час
                    break;
            }
        });

        // Обновление данных о цене
        this.formState.data.price = {
            base: Math.round(basePrice),
            services: servicesTotal,
            total: Math.round(basePrice + servicesTotal)
        };

        // Обновление интерфейса
        this.updatePriceDisplay();
    },

    // Обновление отображения цены
    updatePriceDisplay: function() {
        const servicesTotalElement = document.getElementById('servicesTotal');
        const totalPriceElement = document.querySelector('.total-price');

        if (servicesTotalElement) {
            servicesTotalElement.textContent =
                App.formatNumber(this.formState.data.price.services) + ' ₽';
        }

        if (totalPriceElement) {
            totalPriceElement.textContent =
                App.formatNumber(this.formState.data.price.total) + ' ₽';
        }
    },

    // Обновление списка услуг
    updateServices: function(checkbox) {
        const serviceValue = checkbox.value;

        if (checkbox.checked) {
            // Добавляем услугу, если ее нет в списке
            if (!this.formState.data.payment.services.includes(serviceValue)) {
                this.formState.data.payment.services.push(serviceValue);
            }
        } else {
            // Удаляем услугу из списка
            const index = this.formState.data.payment.services.indexOf(serviceValue);
            if (index > -1) {
                this.formState.data.payment.services.splice(index, 1);
            }
        }
    },

    // Поиск адреса (симуляция)
    searchAddress: function(query) {
        if (query.length < 3) return;

        console.log('🔍 Searching address:', query);

        // В реальном приложении здесь будет запрос к API карт
        // Пока просто симулируем поиск
        const suggestions = [
            'Москва, ул. Тверская, д. 1',
            'Москва, Ленинградский проспект, д. 15',
            'Москва, Проспект Мира, д. 101',
            'Москва, ул. Новый Арбат, д. 24'
        ];

        // Можно показать подсказки
        if (query.length > 5) {
            this.showAddressSuggestions(suggestions);
        }
    },

    // Показ подсказок адреса
    showAddressSuggestions: function(suggestions) {
        // В реальном приложении здесь будет отображение подсказок
        console.log('📍 Address suggestions:', suggestions);
    },

    // Отправка заявки
    submitOrder: function() {
        // Финальная валидация
        if (!this.validateCurrentStep()) {
            App.showNotification('Пожалуйста, заполните все обязательные поля', 'warning');
            return;
        }

        // Сохранение данных последнего шага
        this.saveCurrentStepData();

        // Подготовка данных для отправки
        const orderData = this.prepareOrderData();

        // Показать индикатор загрузки
        this.showLoading(true);

        // Симуляция отправки на сервер
        setTimeout(() => {
            this.showLoading(false);

            // В реальном приложении здесь будет fetch запрос
            console.log('📤 Submitting order:', orderData);

            // Показать подтверждение
            this.showConfirmation(orderData);

            // Сброс формы
            this.resetForm();

            // Переключение на главный экран
            App.switchToScreen('roleScreen');

            App.showNotification('Заявка успешно создана!', 'success');
        }, 1500);
    },

    // Подготовка данных заявки для отправки
    prepareOrderData: function() {
        return {
            userId: App.state.user.id,
            timestamp: new Date().toISOString(),
            orderNumber: this.generateOrderNumber(),
            status: 'pending',
            ...this.formState.data,

            // Дополнительные метаданные
            metadata: {
                appVersion: App.config.version,
                userAgent: navigator.userAgent,
                platform: navigator.platform
            }
        };
    },

    // Генерация номера заявки
    generateOrderNumber: function() {
        const date = new Date();
        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');

        return `ORD-${year}${month}${day}-${random}`;
    },

    // Показать подтверждение
    showConfirmation: function(orderData) {
        const confirmationMessage = `
            ✅ Заявка #${orderData.orderNumber} создана!

            Детали заявки:
            • Маршрут: ${orderData.location?.address || 'Не указан'} → ${orderData.direction.warehouse}
            • Груз: ${orderData.cargo.count} ${orderData.cargo.type === 'box' ? 'коробок' : 'палет'}
            • Вес: ${App.formatNumber(orderData.cargo.totalWeight)} кг
            • Дата погрузки: ${orderData.schedule.loadDate}
            • Стоимость: ${App.formatNumber(orderData.price.total)} ₽

            Статус заявки можно отслеживать в разделе "Мои заявки".
        `;

        // В реальном приложении можно открыть модальное окно с деталями
        console.log(confirmationMessage);

        // Показать уведомление в Telegram Web App
        if (window.Telegram?.WebApp) {
            Telegram.WebApp.showAlert(confirmationMessage);
        }
    },

    // Показать/скрыть индикатор загрузки
    showLoading: function(show) {
        const submitButton = document.querySelector('.btn-confirm');
        if (!submitButton) return;

        if (show) {
            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Отправка...';
            submitButton.disabled = true;
        } else {
            submitButton.innerHTML = '<i class="fas fa-check-circle"></i> Создать заявку';
            submitButton.disabled = false;
        }
    },

    // Сброс формы
    resetForm: function() {
        this.formState = {
            currentStep: 1,
            totalSteps: 5,
            data: {
                location: null,
                cargo: {
                    count: 1,
                    type: 'box',
                    weightPerItem: 10,
                    totalWeight: 10,
                    totalVolume: 0.096
                },
                schedule: {
                    loadDate: '',
                    loadTimeFrom: '08:00',
                    loadTimeTo: '10:00',
                    unloadDate: '',
                    unloadTimeFrom: '08:00',
                    unloadTimeTo: '10:00'
                },
                direction: {
                    marketplace: 'wb',
                    warehouse: '',
                    contact: '',
                    contactType: 'phone'
                },
                payment: {
                    type: 'card',
                    services: []
                },
                price: {
                    base: 2500,
                    services: 0,
                    total: 2500
                }
            },
            isValid: false
        };

        // Сброс интерфейса
        this.showStep(1);
        this.updateProgress();
        this.setDefaultDates();
        this.updateSummary();
        this.calculatePrice();

        // Сброс полей ввода
        const addressInput = document.getElementById('loadAddress');
        if (addressInput) addressInput.value = '';

        const contactInput = document.getElementById('contactValue');
        if (contactInput) contactInput.value = '';

        // Сброс чекбоксов услуг
        document.querySelectorAll('.service-checkbox').forEach(cb => {
            cb.checked = false;
        });
    },

    // Получение истории заявок
    getOrderHistory: function() {
        // В реальном приложении здесь будет запрос к API
        return [
            {
                id: 1,
                orderNumber: 'ORD-240101-001',
                date: '2024-01-15',
                from: 'Москва, ул. Тверская, 1',
                to: 'Коледино',
                status: 'completed',
                price: 3200
            },
            {
                id: 2,
                orderNumber: 'ORD-240101-002',
                date: '2024-01-16',
                from: 'Москва, Ленинградский пр-т, 15',
                to: 'Подольск',
                status: 'in_progress',
                price: 2800
            }
        ];
    },

    // Получение статуса заявки
    getOrderStatus: function(orderId) {
        // В реальном приложении здесь будет запрос к API
        const statuses = ['pending', 'accepted', 'in_progress', 'completed', 'cancelled'];
        return {
            orderId,
            status: statuses[Math.floor(Math.random() * statuses.length)],
            driver: null,
            estimatedArrival: null,
            lastUpdate: new Date().toISOString()
        };
    }
};

// Глобальные функции для HTML
function customerNextStep() {
    CustomerModule.nextStep();
}

function customerPrevStep() {
    CustomerModule.prevStep();
}

function submitCustomerOrder() {
    CustomerModule.submitOrder();
}

function changePlaceCount(delta) {
    const countElement = document.getElementById('placeCount');
    if (!countElement) return;

    let count = parseInt(countElement.textContent) || 1;
    count += delta;

    if (count < 1) count = 1;
    if (count > 999) count = 999;

    countElement.textContent = count;

    // Обновление в состоянии модуля
    CustomerModule.formState.data.cargo.count = count;
    CustomerModule.updateSummary();
    CustomerModule.calculatePrice();
}

function selectCargoType(type) {
    CustomerModule.formState.data.cargo.type = type;
    CustomerModule.updateSummary();
    CustomerModule.calculatePrice();
}

function selectMarketplace(mp) {
    CustomerModule.formState.data.direction.marketplace = mp;
    CustomerModule.calculatePrice();
}

function selectPayment(type) {
    CustomerModule.formState.data.payment.type = type;
}

// Функция для инициализации формы клиента
function initCustomerForm() {
    CustomerModule.init();
}

// Экспорт для использования в других модулях
export {
    CustomerModule,
    customerNextStep,
    customerPrevStep,
    submitCustomerOrder,
    changePlaceCount,
    selectCargoType,
    selectMarketplace,
    selectPayment,
    initCustomerForm
};