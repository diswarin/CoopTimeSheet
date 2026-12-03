<?php
require __DIR__ . '/../private/bot.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
  bot_json(['ok' => true]);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
  bot_json(['ok' => false, 'error' => 'Method not allowed'], 405);
}

$body = json_decode(bot_body(), true);
$pin = is_array($body) ? trim((string) ($body['pin'] ?? '')) : '';
$expected = trim((string) (bot_config()['adminPin'] ?? ''));
if ($expected === '' || !hash_equals($expected, $pin)) {
  bot_json(['ok' => false, 'error' => 'PIN ไม่ถูกต้อง'], 401);
}

bot_json(['ok' => true]);
