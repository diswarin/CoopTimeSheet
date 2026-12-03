<?php
require __DIR__ . '/../private/bot.php';
header('X-Webhook-Handler: discord-events');
$config = bot_config();
$body = bot_body();
$publicKey = (string) ($config['discordPublicKey'] ?? '');
$signature = bot_header('X-Signature-Ed25519');
$timestamp = bot_header('X-Signature-Timestamp');
if ($publicKey !== '' && !bot_verify_discord($body, $publicKey, $signature, $timestamp)) {
  http_response_code(401);
  header('Content-Type: text/plain');
  echo 'Invalid request signature';
  exit;
}
$interaction = json_decode($body, true);
if (!is_array($interaction)) {
  $interaction = [];
}
// Discord Event Webhook ping: { "version": 1, "type": 0 }. Acknowledge with 204 and an empty body.
if (isset($interaction['version']) && (int) ($interaction['type'] ?? -1) === 0) {
  http_response_code(204);
  header('Content-Length: 0');
  exit;
}
if ((int) ($interaction['type'] ?? 0) === 1) {
  bot_json(['type' => 1]);
}
if (($interaction['type'] ?? 0) !== 2) {
  bot_json(['ok' => false, 'error' => 'Unsupported interaction type'], 400);
}
$name = (string) ($interaction['data']['name'] ?? '');
$options = $interaction['data']['options'] ?? [];
$get = function (string $key) use ($options) {
  foreach ($options as $option) {
    if (($option['name'] ?? '') === $key) {
      return $option['value'] ?? '';
    }
  }
  return '';
};
$command = 'ช่วยเหลือ';
if ($name === 'link') {
  $command = 'ผูกบัญชี ' . $get('student_code');
} elseif ($name === 'checkin') {
  $command = 'เข้างาน';
} elseif ($name === 'checkout') {
  $lunch = $get('lunch');
  $act = $get('activities') ?: 'ปฏิบัติงานฝึกงาน';
  $command = $lunch !== '' ? "ออกงาน {$lunch} {$act}" : "ออกงาน {$act}";
} elseif ($name === 'log') {
  $range = $get('time_range');
  $act = $get('activities') ?: 'ปฏิบัติงานฝึกงาน';
  $lunch = $get('lunch');
  $command = $lunch !== '' ? "ลงเวลา {$range} {$lunch} {$act}" : "ลงเวลา {$range} {$act}";
} elseif ($name === 'status') {
  $command = 'สรุป';
}
$userId = (string) ($interaction['member']['user']['id'] ?? $interaction['user']['id'] ?? '');
$db = bot_load();
$result = bot_command($db, 'discord', $userId, $command);
if (!empty($result['mutated'])) {
  bot_save($db);
  if (!empty($result['studentId'])) {
    bot_push_sheets($db, $result['studentId']);
  }
}
bot_json([
  'type' => 4,
  'data' => [
    'content' => $result['replyText'],
    'flags' => 64,
  ],
]);
