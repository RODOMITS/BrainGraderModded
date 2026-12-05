"""Receive /start alongside the web server using Telegram long polling.

Bot API: https://core.telegram.org/bots/api#getupdates
"""
from html import escape
from contextlib import closing
import hashlib
import json
import logging
import os
from pathlib import Path
import secrets
import sqlite3
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit, urlunsplit
from urllib.request import Request, urlopen

log = logging.getLogger('brainrot.telegram')
DEFAULT_APP_URL = 'https://brainrotgradermodded.bothost.tech/'
EXPERIMENT_PATH = '/experiment'
EXPERIMENT_USER_IDS = frozenset({5863082477, 1821268346})
CHANNEL_USERNAME = '@rodomitsssab'
CHANNEL_URL = 'https://t.me/' + CHANNEL_USERNAME[1:]


class TelegramError(Exception):
    def __init__(self, code, retry_after=5, description=None):
        self.code = code
        self.retry_after = retry_after
        self.description = description


def call(token, method, payload, photo=None, *, timeout=40):
    if photo is None:
        data = json.dumps(payload).encode('utf-8')
        content_type = 'application/json'
    else:
        boundary = 'Brainrot' + secrets.token_hex(16)
        chunks = []
        for key, value in payload.items():
            if isinstance(value, (dict, list)):
                value = json.dumps(value, ensure_ascii=False)
            chunks.append((f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n'
                           f'{value}\r\n').encode('utf-8'))
        chunks.append((f'--{boundary}\r\nContent-Disposition: form-data; name="photo"; '
                       'filename="welcome.png"\r\nContent-Type: image/png\r\n\r\n').encode('utf-8'))
        chunks.extend([photo, f'\r\n--{boundary}--\r\n'.encode('utf-8')])
        data = b''.join(chunks)
        content_type = f'multipart/form-data; boundary={boundary}'
    req = Request(
        f'https://api.telegram.org/bot{token}/{method}',
        data=data,
        headers={'Content-Type': content_type},
    )
    try:
        with urlopen(req, timeout=timeout) as response:
            result = json.load(response)
    except HTTPError as error:
        try:
            result = json.loads(error.read())
        except (ValueError, OSError):
            raise TelegramError(error.code) from None
    except (URLError, OSError, ValueError):
        # Never put the token-bearing request URL in the logs.
        raise TelegramError('network') from None
    if not result.get('ok'):
        raise TelegramError(result.get('error_code', 'unknown'),
                            result.get('parameters', {}).get('retry_after', 5),
                            result.get('description'))
    return result['result']


def is_channel_subscriber(token, user_id):
    member = call(token, 'getChatMember', {
        'chat_id': CHANNEL_USERNAME,
        'user_id': user_id,
    }, timeout=3)
    status = member['status']
    if status == 'restricted':
        return member.get('is_member') is True
    return status in ('creator', 'administrator', 'member')


def welcome(token, app_url, message, database_path, bot_key):
    if message.get('chat', {}).get('type') != 'private':
        return
    text = message.get('text', '')
    command = text.split(maxsplit=1)[0].split('@', 1)[0] if text else ''
    if command != '/start':
        return
    chat_id = message['chat']['id']
    welcome_key = f'{bot_key}:welcome:{chat_id}'
    with closing(sqlite3.connect(database_path, timeout=15)) as conn:
        previous = conn.execute('SELECT value FROM settings WHERE key=?', (welcome_key,)).fetchone()
    sender = message.get('from', {})
    name = escape(sender.get('first_name') or 'игрок')
    keyboard = [[{'text': '🎮 Играть', 'web_app': {'url': app_url}}]]
    if sender.get('id') in EXPERIMENT_USER_IDS:
        parsed = urlsplit(app_url)
        experiment_url = urlunsplit((parsed.scheme, parsed.netloc, EXPERIMENT_PATH, '', ''))
        keyboard.append([{'text': '🚀 Играть в тест версию', 'web_app': {'url': experiment_url}}])
    keyboard.append([{'text': '📢 Наш Telegram-канал', 'url': CHANNEL_URL}])
    payload = {
        'chat_id': chat_id,
        'parse_mode': 'HTML',
        'text': (
            f'Добро пожаловать в <b>Brainrot Grader ‼️MODDED‼️</b>, {name}! 👋\n\n'
            'Кейсы, апгрейдер и мистери с брейнротами из Steal a Brainrot.\n'
            'Sandbox версия @brainrotgrader'
        ),
        'reply_markup': {'inline_keyboard': keyboard},
    }
    photo_path = Path(__file__).resolve().parent / 'assets' / 'welcome-modded.png'
    if photo_path.is_file():
        payload['caption'] = payload.pop('text')
        sent = call(token, 'sendPhoto', payload, photo=photo_path.read_bytes())
    else:
        sent = call(token, 'sendMessage', payload)

    # Keep the new greeting even when Telegram refuses to remove the old one.
    with closing(sqlite3.connect(database_path, timeout=15)) as conn, conn:
        conn.execute('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)',
                     (welcome_key, str(sent['message_id'])))
    if previous:
        retire_welcome(token, chat_id, int(previous[0]))


def retire_welcome(token, chat_id, message_id):
    payload = dict(chat_id=chat_id, message_id=message_id)
    try:
        call(token, 'deleteMessage', payload, timeout=5)
    except TelegramError as error:
        if error.code != 400:
            log.warning('Telegram: previous welcome cleanup failed (code %s).', error.code)
            return
        # Older bot messages may still allow removing their outdated Play button.
        try:
            call(token, 'editMessageReplyMarkup', dict(payload, reply_markup={'inline_keyboard': []}), timeout=5)
        except TelegramError as edit_error:
            log.warning('Telegram: previous welcome keyboard cleanup failed (code %s).', edit_error.code)


def closed_checkout_update(token, update):
    query = update.get('pre_checkout_query')
    if query:
        call(token, 'answerPreCheckoutQuery', {
            'pre_checkout_query_id': query['id'], 'ok': False, 'error_message': 'Этот заказ больше недоступен.',
        }, timeout=5)
        return True
    message = update.get('message', {})
    if message.get('chat', {}).get('type') != 'private':
        return False
    text = message.get('text', '').split()
    command = text[0].split('@', 1)[0] if text else ''
    if message.get('successful_payment') or command == '/paysupport':
        reply = 'По оплате напиши @RODOMITS и приложи квитанцию Telegram.'
    elif command == '/start' and len(text) == 2 and text[1].startswith('named_'):
        reply = 'Этот заказ больше недоступен.'
    else:
        return False
    call(token, 'sendMessage', {'chat_id': message['chat']['id'], 'text': reply}, timeout=5)
    return True


def polling(token, app_url, database_path):
    # Scope the saved position to this bot, without storing its token.
    key = 'telegram_offset_' + hashlib.sha256(token.encode()).hexdigest()[:16]
    with sqlite3.connect(database_path, timeout=15) as conn:
        row = conn.execute('SELECT value FROM settings WHERE key=?', (key,)).fetchone()
        offset = int(row[0]) if row else 0
    log.warning('Telegram: /start handler running.')
    while True:
        try:
            updates = call(token, 'getUpdates', {
                'offset': offset, 'timeout': 25, 'allowed_updates': ['message', 'pre_checkout_query'],
            })
            for update in updates:
                if 'message' in update or 'pre_checkout_query' in update:
                    try:
                        if not closed_checkout_update(token, update):
                            welcome(token, app_url, update['message'], database_path, key)
                    except TelegramError as error:
                        # A blocked/deleted chat must not hold up every other user.
                        if error.code not in (400, 403):
                            raise
                        log.warning('Telegram: cannot reply to a chat (code %s).', error.code)
                offset = update['update_id'] + 1
                with sqlite3.connect(database_path, timeout=15) as conn:
                    conn.execute('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)', (key, str(offset)))
        except TelegramError as error:
            if error.code in (401, 404):
                log.error('Telegram: invalid BOT_TOKEN; /start handler stopped.')
                return
            if error.code == 409:
                log.error('Telegram: polling conflict. Stop other bot instances or remove its existing webhook.')
            else:
                log.warning('Telegram: request failed (code %s); retrying.', error.code)
            time.sleep(max(3, min(float(error.retry_after), 60)))
        except (sqlite3.Error, KeyError, TypeError, ValueError):
            log.error('Telegram: could not process an update; retrying.')
            time.sleep(5)


def notify_presence(token, database_path, owner, ttl):
    while True:
        try:
            with closing(sqlite3.connect(database_path, timeout=5)) as conn:
                conn.row_factory = sqlite3.Row
                now = time.time()
                minute = int(now // 60)
                if not conn.execute('SELECT 1 FROM online_samples WHERE minute=?', (minute,)).fetchone():
                    with conn:
                        conn.execute("""INSERT OR IGNORE INTO online_samples
                            SELECT ?, COUNT(*) FROM site_presence WHERE user_id GLOB 'tg:*' AND seen>?""",
                                     (minute, now - ttl))
                        conn.execute('DELETE FROM online_samples WHERE minute<=?', (minute - 1440,))
                rows = conn.execute("""SELECT r.*,u.name,p.username,COALESCE(p.seen>?,0) AS online
                    FROM presence_reminders r JOIN users u ON u.id=r.user_id
                    LEFT JOIN site_presence p ON p.user_id=r.user_id""", (time.time() - ttl,)).fetchall()
                for row in rows:
                    online = row['online']
                    if online == row['was_online']:
                        continue
                    enabled = row['on_enter'] if online else row['on_leave']
                    if enabled:
                        name = '@' + row['username'] if row['username'] else row['name']
                        status = 'сейчас онлайн' if online else 'больше не онлайн'
                        try:
                            call(token, 'sendMessage', {
                                'chat_id': owner,
                                'text': f'{name} (ID {row["user_id"][3:]}) {status} в Modded.',
                            }, timeout=5)
                        except TelegramError as error:
                            log.warning('Presence reminder could not be delivered (%s).', error.code)
                            if error.code == 429:
                                time.sleep(max(5, min(error.retry_after, 60)))
                                break
                            continue
                    with conn:
                        conn.execute('UPDATE presence_reminders SET was_online=? WHERE user_id=? AND was_online=?',
                                     (online, row['user_id'], row['was_online']))
        except (TelegramError, sqlite3.Error) as error:
            log.warning('Presence reminder failed (%s).', getattr(error, 'code', type(error).__name__))
        time.sleep(5)


def start_bot(database_path, owner, online_ttl):
    token = os.getenv('BOT_TOKEN', '').strip()
    if not token:
        log.warning('Telegram: BOT_TOKEN is missing; /start handler disabled.')
        return
    app_url = os.getenv('MINI_APP_URL', DEFAULT_APP_URL).strip()
    parsed = urlsplit(app_url)
    if parsed.scheme != 'https' or not parsed.netloc or parsed.username or parsed.password:
        log.error('Telegram: MINI_APP_URL must be a valid public HTTPS URL; /start handler disabled.')
        return
    threading.Thread(target=polling, args=(token, app_url, Path(database_path)),
                     name='telegram-polling', daemon=True).start()
    threading.Thread(target=notify_presence, args=(token, database_path, owner, online_ttl),
                     name='presence-reminders', daemon=True).start()
