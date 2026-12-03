<?php
require __DIR__ . '/../private/bot.php';
$config = bot_config();
$body = bot_body();
$secret = (string) ($config['lineSecret'] ?? '');
$signature = (string) ($_SERVER['HTTP_X_LINE_SIGNATURE'] ?? '');
if ($secret !== '' && !bot_verify_line($body, $secret, $signature)) {
  bot_json(['ok' => false, 'error' => 'Invalid LINE signature'], 401);
}
$payload = json_decode($body, true);
$events = is_array($payload['events'] ?? null) ? $payload['events'] : [];
$db = bot_load();
foreach ($events as $event) {
  if (($event['type'] ?? '') === 'follow') {
    bot_line_reply(
      (string) ($config['lineToken'] ?? ''),
      (string) ($event['replyToken'] ?? ''),
      "สวัสดีจาก CoopTimeSheet\nนักศึกษาพิมพ์: ผูกบัญชี <รหัสนักศึกษา>\nพี่เลี้ยงพิมพ์: ผูกพี่เลี้ยง"
    );
    continue;
  }
  if (($event['type'] ?? '') !== 'message' || ($event['message']['type'] ?? '') !== 'text') {
    continue;
  }
  $userId = (string) ($event['source']['userId'] ?? '');
  $text = (string) ($event['message']['text'] ?? '');
  $result = bot_command($db, 'line', $userId, $text);
  if (!empty($result['mutated'])) {
    bot_save($db);
    if (!empty($result['studentId'])) {
      bot_push_sheets($db, $result['studentId']);
    }
  }
  bot_line_reply((string) ($config['lineToken'] ?? ''), (string) ($event['replyToken'] ?? ''), (string) $result['replyText']);
}
bot_json(['ok' => true]);
