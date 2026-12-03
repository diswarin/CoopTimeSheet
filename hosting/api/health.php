<?php
require __DIR__ . '/../private/bot.php';
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  bot_json(['ok' => true]);
}
$config = bot_config();
bot_json([
  'ok' => true,
  'env' => 'production',
  'channels' => [
    'web' => true,
    'line' => !empty($config['lineToken']),
    'discord' => !empty($config['discordPublicKey']),
  ],
    'auth' => [
      'google' => !empty($config['googleClientId']) && !empty($config['googleClientSecret']),
      'line' => (!empty($config['lineLoginChannelId']) || !empty($config['lineChannelId']))
        && (!empty($config['lineLoginChannelSecret']) || !empty($config['lineSecret'])),
    ],
    'sheetsConfigured' => !empty($config['sheetsUrl']),
]);
