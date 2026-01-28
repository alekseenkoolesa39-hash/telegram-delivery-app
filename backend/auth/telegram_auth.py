import hashlib
import hmac
import json
from typing import Dict, Optional
from config import Config


def validate_telegram_data(init_data: str) -> Optional[Dict]:
    """
    Валидация данных от Telegram Web App
    https://core.telegram.org/bots/webapps#validating-data-received-via-the-web-app
    """
    try:
        # Разбираем query string
        parsed_data = {}
        for item in init_data.split('&'):
            if '=' in item:
                key, value = item.split('=', 1)
                parsed_data[key] = value

        # Проверяем хэш
        data_check_string = '\n'.join(
            f"{k}={parsed_data[k]}"
            for k in sorted(parsed_data.keys())
            if k != 'hash'
        )

        # Создаем секретный ключ
        secret_key = hmac.new(
            key=b"WebAppData",
            msg=Config.TELEGRAM_BOT_TOKEN.encode(),
            digestmod=hashlib.sha256
        ).digest()

        # Вычисляем хэш
        computed_hash = hmac.new(
            key=secret_key,
            msg=data_check_string.encode(),
            digestmod=hashlib.sha256
        ).hexdigest()

        # Сравниваем хэши
        if computed_hash != parsed_data.get('hash'):
            return None

        # Парсим user данные
        if 'user' in parsed_data:
            user_data = json.loads(parsed_data['user'])
            return {
                'id': user_data.get('id'),
                'first_name': user_data.get('first_name'),
                'last_name': user_data.get('last_name'),
                'username': user_data.get('username'),
                'language_code': user_data.get('language_code'),
                'is_premium': user_data.get('is_premium', False)
            }

        return None

    except Exception as e:
        print(f"Telegram validation error: {e}")
        return None


async def get_or_create_user(telegram_data: Dict) -> Dict:
    """
    Получаем или создаем пользователя в базе данных
    """
    from database import users, database

    # Ищем пользователя
    query = users.select().where(users.c.telegram_id == telegram_data['id'])
    user = await database.fetch_one(query)

    if user:
        return dict(user)

    # Создаем нового пользователя
    new_user = {
        'telegram_id': telegram_data['id'],
        'username': telegram_data.get('username'),
        'first_name': telegram_data.get('first_name'),
        'last_name': telegram_data.get('last_name'),
        'language_code': telegram_data.get('language_code', 'ru'),
        'role': 'user',  # По умолчанию обычный пользователь
        'created_at': datetime.utcnow()
    }

    query = users.insert().values(**new_user)
    user_id = await database.execute(query)

    return {**new_user, 'id': user_id}