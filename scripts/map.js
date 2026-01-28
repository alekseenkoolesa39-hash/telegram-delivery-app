/**
 * LogiQuick - Модуль карт
 * Работа с картами и геолокацией
 */

const MapModule = {
    // Конфигурация карт
    config: {
        // Настройки для разных провайдеров карт
        providers: {
            yandex: {
                apiKey: 'ваш_api_ключ',
                lang: 'ru_RU',
                version: '2.1'
            },
            google: {
                apiKey: 'ваш_api_ключ',
                language: 'ru',
                region: 'RU'
            },
            osm: {
                tileServer: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
                attribution: '© OpenStreetMap contributors'
            }
        },
        defaultProvider: 'yandex',
        defaultCenter: [55.7558, 37.6173], // Москва
        defaultZoom: 12,
        maxZoom: 18,
        minZoom: 8
    },

    // Состояние карты
    state: {
        map: null,
        provider: null,
        markers: [],
        routes: [],
        userMarker: null,
        isLoading: false,
        isInitialized: false
    },

    // Инициализация карты
    init: function(containerId, options = {}) {
        console.log('🗺️ Map module initializing...');

        const container = document.getElementById(containerId);
        if (!container) {
            console.error('❌ Map container not found:', containerId);
            return;
        }

        // Очистка контейнера
        container.innerHTML = '';

        // Настройка параметров
        const config = { ...this.config, ...options };
        this.state.provider = config.defaultProvider;

        // Создание карты в зависимости от провайдера
        this.createMap(container, config);

        // Добавление базовых элементов управления
        this.addControls();

        // Инициализация местоположения пользователя
        this.initUserLocation();

        this.state.isInitialized = true;
        console.log('✅ Map module initialized');
    },

    // Создание карты в зависимости от провайдера
    createMap: function(container, config) {
        try {
            switch (this.state.provider) {
                case 'yandex':
                    this.initYandexMap(container, config);
                    break;
                case 'google':
                    this.initGoogleMap(container, config);
                    break;
                case 'osm':
                    this.initOSMMap(container, config);
                    break;
                default:
                    this.showMapPlaceholder(container);
                    break;
            }
        } catch (error) {
            console.error('❌ Error creating map:', error);
            this.showMapPlaceholder(container);
        }
    },

    // Инициализация Яндекс.Карт
    initYandexMap: function(container, config) {
        // Проверка наличия API Яндекс.Карт
        if (typeof ymaps === 'undefined') {
            this.loadYandexMapsAPI(config).then(() => {
                this.createYandexMapInstance(container, config);
            }).catch(error => {
                console.error('❌ Failed to load Yandex Maps:', error);
                this.fallbackToOSM(container, config);
            });
        } else {
            this.createYandexMapInstance(container, config);
        }
    },

    // Загрузка API Яндекс.Карт
    loadYandexMapsAPI: function(config) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = `https://api-maps.yandex.ru/${config.providers.yandex.version}/?apikey=${config.providers.yandex.apiKey}&lang=${config.providers.yandex.lang}`;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    },

    // Создание экземпляра Яндекс.Карты
    createYandexMapInstance: function(container, config) {
        ymaps.ready(() => {
            this.state.map = new ymaps.Map(container, {
                center: config.defaultCenter,
                zoom: config.defaultZoom,
                controls: []
            });

            // Добавление стандартных элементов управления
            this.state.map.controls.add('zoomControl');
            this.state.map.controls.add('typeSelector');
            this.state.map.controls.add('fullscreenControl');

            this.onMapReady();
        });
    },

    // Инициализация Google Maps
    initGoogleMap: function(container, config) {
        if (typeof google === 'undefined') {
            this.loadGoogleMapsAPI(config).then(() => {
                this.createGoogleMapInstance(container, config);
            }).catch(error => {
                console.error('❌ Failed to load Google Maps:', error);
                this.fallbackToOSM(container, config);
            });
        } else {
            this.createGoogleMapInstance(container, config);
        }
    },

    // Загрузка Google Maps API
    loadGoogleMapsAPI: function(config) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = `https://maps.googleapis.com/maps/api/js?key=${config.providers.google.apiKey}&language=${config.providers.google.language}&region=${config.providers.google.region}`;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    },

    // Создание экземпляра Google Карты
    createGoogleMapInstance: function(container, config) {
        this.state.map = new google.maps.Map(container, {
            center: { lat: config.defaultCenter[0], lng: config.defaultCenter[1] },
            zoom: config.defaultZoom,
            disableDefaultUI: false,
            zoomControl: true,
            mapTypeControl: true,
            fullscreenControl: true
        });

        this.onMapReady();
    },

    // Инициализация OpenStreetMap
    initOSMMap: function(container, config) {
        if (typeof L === 'undefined') {
            this.loadLeafletAPI().then(() => {
                this.createLeafletMapInstance(container, config);
            }).catch(error => {
                console.error('❌ Failed to load Leaflet:', error);
                this.showMapPlaceholder(container);
            });
        } else {
            this.createLeafletMapInstance(container, config);
        }
    },

    // Загрузка Leaflet (для OSM)
    loadLeafletAPI: function() {
        return new Promise((resolve, reject) => {
            // Проверяем, есть ли уже Leaflet
            if (typeof L !== 'undefined') {
                resolve();
                return;
            }

            // Загружаем Leaflet CSS
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            document.head.appendChild(link);

            // Загружаем Leaflet JS
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    },

    // Создание экземпляра Leaflet карты
    createLeafletMapInstance: function(container, config) {
        this.state.map = L.map(container).setView(
            config.defaultCenter,
            config.defaultZoom
        );

        // Добавление OSM тайлов
        L.tileLayer(config.providers.osm.tileServer, {
            attribution: config.providers.osm.attribution,
            maxZoom: config.maxZoom,
            minZoom: config.minZoom
        }).addTo(this.state.map);

        this.onMapReady();
    },

    // Резервный вариант на OSM
    fallbackToOSM: function(container, config) {
        console.log('🔄 Falling back to OSM');
        this.state.provider = 'osm';
        this.initOSMMap(container, config);
    },

    // Заглушка для карты
    showMapPlaceholder: function(container) {
        container.innerHTML = `
            <div class="map-placeholder">
                <i class="fas fa-map"></i>
                <h4>Карта временно недоступна</h4>
                <p>Пожалуйста, проверьте подключение к интернету</p>
                <button class="btn-secondary" onclick="MapModule.retryLoad()">
                    <i class="fas fa-sync-alt"></i> Попробовать снова
                </button>
            </div>
        `;
    },

    // Повторная загрузка карты
    retryLoad: function() {
        const container = this.state.map?.getContainer?.() ||
                         document.querySelector('.map-container');
        if (container) {
            this.init(container.id);
        }
    },

    // Обработчик готовности карты
    onMapReady: function() {
        console.log('✅ Map ready');

        // Генерируем событие готовности карты
        const event = new CustomEvent('mapReady', {
            detail: { provider: this.state.provider }
        });
        document.dispatchEvent(event);

        // Добавляем обработчики событий карты
        this.addMapEventListeners();
    },

    // Добавление элементов управления
    addControls: function() {
        // Добавляем пользовательские элементы управления
        this.addLocationButton();
        this.addSearchBox();
    },

    // Кнопка определения местоположения
    addLocationButton: function() {
        const button = document.createElement('button');
        button.className = 'map-control location-button';
        button.innerHTML = '<i class="fas fa-location-arrow"></i>';
        button.title = 'Определить мое местоположение';
        button.onclick = () => this.centerOnUserLocation();

        // Добавляем кнопку в зависимости от провайдера
        if (this.state.provider === 'yandex' && this.state.map) {
            this.state.map.controls.add(button, { float: 'right' });
        } else if (this.state.provider === 'google' && this.state.map) {
            button.style.position = 'absolute';
            button.style.top = '10px';
            button.style.right = '10px';
            button.style.zIndex = '1000';
            this.state.map.getDiv().appendChild(button);
        } else if (this.state.provider === 'osm' && this.state.map) {
            L.control.custom({
                position: 'topright',
                content: button.outerHTML
            }).addTo(this.state.map);
        }
    },

    // Поиск по адресу
    addSearchBox: function() {
        const searchBox = document.createElement('div');
        searchBox.className = 'map-search-box';
        searchBox.innerHTML = `
            <div class="search-container">
                <i class="fas fa-search"></i>
                <input type="text" placeholder="Поиск адреса..." id="mapSearchInput">
                <button class="search-clear" id="clearSearch">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="search-results" id="searchResults"></div>
        `;

        // Добавляем поиск в зависимости от провайдера
        if (this.state.provider === 'yandex' && this.state.map) {
            this.state.map.controls.add(searchBox, { float: 'left' });
        } else if (this.state.provider === 'google' && this.state.map) {
            searchBox.style.position = 'absolute';
            searchBox.style.top = '10px';
            searchBox.style.left = '50px';
            searchBox.style.zIndex = '1000';
            this.state.map.getDiv().appendChild(searchBox);
        }

        // Настройка обработчиков поиска
        this.setupSearchListeners();
    },

    // Настройка обработчиков поиска
    setupSearchListeners: function() {
        const searchInput = document.getElementById('mapSearchInput');
        const clearButton = document.getElementById('clearSearch');

        if (searchInput) {
            let searchTimeout;

            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);

                if (e.target.value.length > 2) {
                    searchTimeout = setTimeout(() => {
                        this.searchAddress(e.target.value);
                    }, 500);
                } else {
                    this.clearSearchResults();
                }
            });

            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.searchAddress(e.target.value);
                }
            });
        }

        if (clearButton) {
            clearButton.addEventListener('click', () => {
                this.clearSearch();
            });
        }
    },

    // Поиск адреса
    searchAddress: function(query) {
        if (!query || query.length < 3) return;

        this.state.isLoading = true;
        this.showLoading(true);

        // В реальном приложении здесь будет запрос к геокодеру
        // В зависимости от провайдера карт

        console.log('🔍 Searching address:', query);

        // Симуляция поиска
        setTimeout(() => {
            const mockResults = this.getMockSearchResults(query);
            this.showSearchResults(mockResults);
            this.state.isLoading = false;
            this.showLoading(false);
        }, 800);
    },

    // Получение моковых результатов поиска
    getMockSearchResults: function(query) {
        return [
            {
                id: 1,
                address: 'Москва, ул. Тверская, д. 1',
                coordinates: [55.757, 37.615],
                type: 'address'
            },
            {
                id: 2,
                address: 'Москва, Красная площадь',
                coordinates: [55.754, 37.620],
                type: 'landmark'
            },
            {
                id: 3,
                address: 'Москва, бизнес-центр "Сити"',
                coordinates: [55.749, 37.539],
                type: 'business'
            },
            {
                id: 4,
                address: 'Москва, метро "Арбатская"',
                coordinates: [55.752, 37.603],
                type: 'station'
            }
        ];
    },

    // Показать результаты поиска
    showSearchResults: function(results) {
        const resultsContainer = document.getElementById('searchResults');
        if (!resultsContainer) return;

        if (results.length === 0) {
            resultsContainer.innerHTML = '<div class="no-results">Ничего не найдено</div>';
            return;
        }

        let resultsHTML = '';
        results.forEach(result => {
            resultsHTML += `
                <div class="search-result-item" data-id="${result.id}"
                     data-lat="${result.coordinates[0]}" data-lng="${result.coordinates[1]}">
                    <i class="fas fa-map-marker-alt"></i>
                    <div>
                        <strong>${result.address}</strong>
                        <small>${this.getResultTypeLabel(result.type)}</small>
                    </div>
                </div>
            `;
        });

        resultsContainer.innerHTML = resultsHTML;
        resultsContainer.classList.add('visible');

        // Добавляем обработчики для результатов
        this.setupSearchResultListeners();
    },

    // Получение метки типа результата
    getResultTypeLabel: function(type) {
        const labels = {
            'address': 'Адрес',
            'landmark': 'Достопримечательность',
            'business': 'Бизнес',
            'station': 'Станция метро'
        };
        return labels[type] || 'Место';
    },

    // Настройка обработчиков результатов поиска
    setupSearchResultListeners: function() {
        const resultItems = document.querySelectorAll('.search-result-item');
        resultItems.forEach(item => {
            item.addEventListener('click', () => {
                const lat = parseFloat(item.dataset.lat);
                const lng = parseFloat(item.dataset.lng);
                const address = item.querySelector('strong').textContent;

                // Центрируем карту на выбранном месте
                this.centerOnCoordinates(lat, lng);

                // Добавляем маркер
                this.addMarker(lat, lng, {
                    title: address,
                    draggable: true
                });

                // Заполняем поле адреса в форме
                this.fillAddressField(address);

                // Очищаем результаты поиска
                this.clearSearchResults();
            });
        });
    },

    // Заполнение поля адреса в форме
    fillAddressField: function(address) {
        const addressInput = document.getElementById('loadAddress');
        if (addressInput) {
            addressInput.value = address;

            // Генерируем событие изменения
            const event = new Event('input', { bubbles: true });
            addressInput.dispatchEvent(event);
        }
    },

    // Очистка результатов поиска
    clearSearchResults: function() {
        const resultsContainer = document.getElementById('searchResults');
        if (resultsContainer) {
            resultsContainer.innerHTML = '';
            resultsContainer.classList.remove('visible');
        }
    },

    // Очистка поиска
    clearSearch: function() {
        const searchInput = document.getElementById('mapSearchInput');
        if (searchInput) {
            searchInput.value = '';
        }
        this.clearSearchResults();
    },

    // Инициализация местоположения пользователя
    initUserLocation: function() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const userLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };

                    this.addUserMarker(userLocation);
                    this.centerOnCoordinates(userLocation.lat, userLocation.lng);

                    // Сохраняем в глобальное состояние
                    if (App.state.driverData) {
                        App.state.driverData.currentLocation = userLocation;
                    }
                },
                (error) => {
                    console.warn('⚠️ Could not get user location:', error);
                    // Используем местоположение по умолчанию
                    this.addUserMarker({
                        lat: this.config.defaultCenter[0],
                        lng: this.config.defaultCenter[1]
                    });
                }
            );
        }
    },

    // Центрирование на местоположении пользователя
    centerOnUserLocation: function() {
        if (this.state.userMarker) {
            const position = this.state.userMarker.getPosition?.() ||
                           this.state.userMarker.getLatLng?.() ||
                           this.state.userMarker;

            if (this.state.provider === 'yandex') {
                this.state.map.setCenter(position);
            } else if (this.state.provider === 'google') {
                this.state.map.setCenter(position);
                this.state.map.setZoom(15);
            } else if (this.state.provider === 'osm') {
                this.state.map.setView(position, 15);
            }
        } else {
            this.initUserLocation();
        }
    },

    // Центрирование на координатах
    centerOnCoordinates: function(lat, lng, zoom = 15) {
        if (!this.state.map) return;

        if (this.state.provider === 'yandex') {
            this.state.map.setCenter([lat, lng], zoom);
        } else if (this.state.provider === 'google') {
            this.state.map.setCenter({ lat, lng });
            this.state.map.setZoom(zoom);
        } else if (this.state.provider === 'osm') {
            this.state.map.setView([lat, lng], zoom);
        }
    },

    // Добавление маркера пользователя
    addUserMarker: function(coords) {
        // Удаляем старый маркер, если есть
        if (this.state.userMarker) {
            this.removeMarker(this.state.userMarker);
        }

        const markerOptions = {
            title: 'Ваше местоположение',
            draggable: false,
            icon: this.getUserMarkerIcon()
        };

        this.state.userMarker = this.addMarker(
            coords.lat,
            coords.lng,
            markerOptions
        );
    },

    // Получение иконки для маркера пользователя
    getUserMarkerIcon: function() {
        if (this.state.provider === 'yandex') {
            return {
                iconLayout: 'default#image',
                iconImageHref: 'assets/icons/user-location.png',
                iconImageSize: [32, 32],
                iconImageOffset: [-16, -16]
            };
        } else if (this.state.provider === 'google') {
            return {
                url: 'assets/icons/user-location.png',
                scaledSize: new google.maps.Size(32, 32),
                anchor: new google.maps.Point(16, 16)
            };
        } else if (this.state.provider === 'osm') {
            return L.icon({
                iconUrl: 'assets/icons/user-location.png',
                iconSize: [32, 32],
                iconAnchor: [16, 16]
            });
        }
    },

    // Добавление маркера
    addMarker: function(lat, lng, options = {}) {
        if (!this.state.map) return null;

        let marker;

        switch (this.state.provider) {
            case 'yandex':
                marker = new ymaps.Placemark([lat, lng], {
                    balloonContent: options.title || 'Метка'
                }, options);
                this.state.map.geoObjects.add(marker);
                break;

            case 'google':
                marker = new google.maps.Marker({
                    position: { lat, lng },
                    map: this.state.map,
                    title: options.title,
                    draggable: options.draggable || false,
                    icon: options.icon
                });
                break;

            case 'osm':
                marker = L.marker([lat, lng], {
                    title: options.title,
                    draggable: options.draggable || false,
                    icon: options.icon
                }).addTo(this.state.map);
                break;
        }

        // Сохраняем маркер
        this.state.markers.push(marker);

        // Добавляем обработчики событий
        this.setupMarkerEvents(marker, options);

        return marker;
    },

    // Настройка событий маркера
    setupMarkerEvents: function(marker, options) {
        if (options.draggable) {
            this.setupDraggableMarker(marker);
        }

        if (options.onClick) {
            this.addMarkerClickListener(marker, options.onClick);
        }
    },

    // Настройка перетаскиваемого маркера
    setupDraggableMarker: function(marker) {
        if (this.state.provider === 'yandex') {
            marker.options.set('draggable', true);

            marker.events.add('dragend', (e) => {
                const coords = marker.geometry.getCoordinates();
                this.onMarkerDragEnd(coords, marker);
            });
        } else if (this.state.provider === 'google') {
            marker.addListener('dragend', (e) => {
                const coords = {
                    lat: e.latLng.lat(),
                    lng: e.latLng.lng()
                };
                this.onMarkerDragEnd(coords, marker);
            });
        } else if (this.state.provider === 'osm') {
            marker.on('dragend', (e) => {
                const coords = marker.getLatLng();
                this.onMarkerDragEnd(coords, marker);
            });
        }
    },

    // Обработчик окончания перетаскивания маркера
    onMarkerDragEnd: function(coords, marker) {
        console.log('📍 Marker dragged to:', coords);

        // Обновление адреса по координатам (геокодирование)
        this.reverseGeocode(coords);

        // Генерируем событие
        const event = new CustomEvent('markerDragged', {
            detail: { coords, marker }
        });
        document.dispatchEvent(event);
    },

    // Обратное геокодирование (координаты → адрес)
    reverseGeocode: function(coords) {
        // В реальном приложении здесь будет запрос к геокодеру
        console.log('🔄 Reverse geocoding:', coords);

        // Симуляция геокодирования
        setTimeout(() => {
            const mockAddress = this.getMockAddressFromCoords(coords);
            this.fillAddressField(mockAddress);
        }, 500);
    },

    // Получение мокового адреса по координатам
    getMockAddressFromCoords: function(coords) {
        // Простая симуляция - возвращаем адрес в зависимости от координат
        const addresses = [
            'Москва, ул. Тверская, д. 1',
            'Москва, Красная площадь',
            'Москва, бизнес-центр "Москва-Сити"',
            'Москва, парк Горького'
        ];

        const index = Math.floor(Math.random() * addresses.length);
        return addresses[index];
    },

    // Добавление обработчика клика на маркер
    addMarkerClickListener: function(marker, callback) {
        if (this.state.provider === 'yandex') {
            marker.events.add('click', callback);
        } else if (this.state.provider === 'google') {
            marker.addListener('click', callback);
        } else if (this.state.provider === 'osm') {
            marker.on('click', callback);
        }
    },

    // Удаление маркера
    removeMarker: function(marker) {
        if (!marker) return;

        switch (this.state.provider) {
            case 'yandex':
                this.state.map.geoObjects.remove(marker);
                break;
            case 'google':
                marker.setMap(null);
                break;
            case 'osm':
                this.state.map.removeLayer(marker);
                break;
        }

        // Удаляем из массива маркеров
        const index = this.state.markers.indexOf(marker);
        if (index > -1) {
            this.state.markers.splice(index, 1);
        }
    },

    // Очистка всех маркеров
    clearMarkers: function() {
        this.state.markers.forEach(marker => {
            this.removeMarker(marker);
        });
        this.state.markers = [];
    },

    // Построение маршрута
    drawRoute: function(fromCoords, toCoords, options = {}) {
        if (!this.state.map) return;

        // Очищаем предыдущие маршруты
        this.clearRoutes();

        let route;

        switch (this.state.provider) {
            case 'yandex':
                route = this.drawYandexRoute(fromCoords, toCoords, options);
                break;
            case 'google':
                route = this.drawGoogleRoute(fromCoords, toCoords, options);
                break;
            case 'osm':
                route = this.drawOSMRoute(fromCoords, toCoords, options);
                break;
        }

        if (route) {
            this.state.routes.push(route);
            return route;
        }
    },

    // Построение маршрута в Яндекс.Картах
    drawYandexRoute: function(fromCoords, toCoords, options) {
        const multiRoute = new ymaps.multiRouter.MultiRoute({
            referencePoints: [
                [fromCoords.lat, fromCoords.lng],
                [toCoords.lat, toCoords.lng]
            ],
            params: {
                routingMode: 'auto'
            }
        }, {
            boundsAutoApply: true,
            routeActiveStrokeWidth: 6,
            routeActiveStrokeColor: '#4361ee',
            routeStrokeWidth: 4,
            routeStrokeColor: '#666666'
        });

        this.state.map.geoObjects.add(multiRoute);
        return multiRoute;
    },

    // Построение маршрута в Google Maps
    drawGoogleRoute: function(fromCoords, toCoords, options) {
        const directionsService = new google.maps.DirectionsService();
        const directionsRenderer = new google.maps.DirectionsRenderer({
            map: this.state.map,
            suppressMarkers: true,
            polylineOptions: {
                strokeColor: '#4361ee',
                strokeWeight: 6
            }
        });

        const request = {
            origin: { lat: fromCoords.lat, lng: fromCoords.lng },
            destination: { lat: toCoords.lat, lng: toCoords.lng },
            travelMode: google.maps.TravelMode.DRIVING
        };

        directionsService.route(request, (result, status) => {
            if (status === 'OK') {
                directionsRenderer.setDirections(result);
            }
        });

        return directionsRenderer;
    },

    // Построение маршрута в OSM
    drawOSMRoute: function(fromCoords, toCoords, options) {
        // Для OSM обычно используется сторонний сервис маршрутизации
        // Здесь упрощенная версия - просто линия

        const route = L.polyline([
            [fromCoords.lat, fromCoords.lng],
            [toCoords.lat, toCoords.lng]
        ], {
            color: '#4361ee',
            weight: 6,
            opacity: 0.8
        }).addTo(this.state.map);

        return route;
    },

    // Очистка маршрутов
    clearRoutes: function() {
        this.state.routes.forEach(route => {
            if (this.state.provider === 'yandex') {
                this.state.map.geoObjects.remove(route);
            } else if (this.state.provider === 'google') {
                route.setMap(null);
            } else if (this.state.provider === 'osm') {
                this.state.map.removeLayer(route);
            }
        });
        this.state.routes = [];
    },

    // Показать/скрыть индикатор загрузки
    showLoading: function(show) {
        const mapContainer = document.querySelector('.map-container');
        if (!mapContainer) return;

        let loader = mapContainer.querySelector('.map-loader');

        if (show) {
            if (!loader) {
                loader = document.createElement('div');
                loader.className = 'map-loader';
                loader.innerHTML = '<div class="loading-spinner"></div>';
                mapContainer.appendChild(loader);
            }
            loader.style.display = 'flex';
        } else if (loader) {
            loader.style.display = 'none';
        }
    },

    // Добавление обработчиков событий карты
    addMapEventListeners: function() {
        // Клик по карте
        if (this.state.provider === 'yandex') {
            this.state.map.events.add('click', (e) => this.onMapClick(e));
        } else if (this.state.provider === 'google') {
            this.state.map.addListener('click', (e) => this.onMapClick(e));
        } else if (this.state.provider === 'osm') {
            this.state.map.on('click', (e) => this.onMapClick(e));
        }
    },

    // Обработчик клика по карте
    onMapClick: function(event) {
        let coords;

        if (this.state.provider === 'yandex') {
            coords = event.get('coords');
        } else if (this.state.provider === 'google') {
            coords = {
                lat: event.latLng.lat(),
                lng: event.latLng.lng()
            };
        } else if (this.state.provider === 'osm') {
            coords = event.latlng;
        }

        console.log('🗺️ Map clicked at:', coords);

        // Добавляем маркер в точке клика
        this.addMarker(coords.lat || coords[0], coords.lng || coords[1], {
            title: 'Выбранная точка',
            draggable: true
        });

        // Генерируем событие
        const mapEvent = new CustomEvent('mapClicked', {
            detail: { coords }
        });
        document.dispatchEvent(mapEvent);
    },

    // Получение текущего центра карты
    getCenter: function() {
        if (!this.state.map) return null;

        switch (this.state.provider) {
            case 'yandex':
                const center = this.state.map.getCenter();
                return { lat: center[0], lng: center[1] };
            case 'google':
                const googleCenter = this.state.map.getCenter();
                return { lat: googleCenter.lat(), lng: googleCenter.lng() };
            case 'osm':
                const osmCenter = this.state.map.getCenter();
                return { lat: osmCenter.lat, lng: osmCenter.lng };
            default:
                return null;
        }
    },

    // Получение текущего зума
    getZoom: function() {
        if (!this.state.map) return null;

        switch (this.state.provider) {
            case 'yandex':
                return this.state.map.getZoom();
            case 'google':
                return this.state.map.getZoom();
            case 'osm':
                return this.state.map.getZoom();
            default:
                return null;
        }
    },

    // Уничтожение карты
    destroy: function() {
        if (this.state.map) {
            // Удаляем все маркеры и маршруты
            this.clearMarkers();
            this.clearRoutes();

            // Удаляем карту
            if (this.state.provider === 'yandex') {
                this.state.map.destroy();
            } else if (this.state.provider === 'google') {
                // Google Maps не имеет явного метода destroy
                this.state.map = null;
            } else if (this.state.provider === 'osm') {
                this.state.map.remove();
            }
        }

        this.state = {
            map: null,
            provider: null,
            markers: [],
            routes: [],
            userMarker: null,
            isLoading: false,
            isInitialized: false
        };
    }
};

// Глобальные функции для инициализации карты
function initMap(containerId) {
    MapModule.init(containerId);
}

// Экспорт модуля
export { MapModule, initMap };