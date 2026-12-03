<?php
require __DIR__ . '/../private/oauth.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
  bot_json(['ok' => true]);
}
$id = isset($_GET['ticket']) ? (string) $_GET['ticket'] : '';
$ticket = oauth_take_ticket($id);
if ($ticket === null) {
  bot_json(['ok' => false, 'error' => 'รหัสยืนยันตัวตนหมดอายุ ลองใหม่อีกครั้ง'], 404);
}
bot_json([
  'ok' => true,
  'intent' => $ticket['intent'] ?? 'login',
  'profile' => $ticket['profile'] ?? null,
]);
