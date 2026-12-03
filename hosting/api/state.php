<?php
require __DIR__ . '/../private/bot.php';
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  bot_json(['ok' => true]);
}
$db = bot_load();
bot_json([
  'ok' => true,
  'students' => $db['students'],
  'entries' => $db['entries'],
  'activeShifts' => $db['activeShifts'],
  'sheetsWebAppUrl' => (string) ($db['sheetsWebAppUrl'] ?? ''),
]);
