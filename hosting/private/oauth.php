<?php

require_once __DIR__ . '/bot.php';

function oauth_value(string $key): string {
  $config = bot_config();
  return isset($config[$key]) ? trim((string) $config[$key]) : '';
}

function oauth_line_credentials(): array {
  return [
    'id' => oauth_value('lineLoginChannelId') !== '' ? oauth_value('lineLoginChannelId') : oauth_value('lineChannelId'),
    'secret' => oauth_value('lineLoginChannelSecret') !== '' ? oauth_value('lineLoginChannelSecret') : oauth_value('lineSecret'),
  ];
}

function oauth_web_app(): string {
  $url = oauth_value('webAppUrl');
  return $url !== '' ? rtrim($url, '/') : 'https://coop.mrdiswarin.com';
}

function oauth_public_base(): string {
  $configured = oauth_value('oauthPublicUrl');
  if ($configured !== '') {
    return rtrim($configured, '/');
  }
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
  $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
  return ($https ? 'https' : 'http') . '://' . $host;
}

function oauth_origin_from(string $url): string {
  $parts = parse_url($url);
  if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
    return '';
  }
  $origin = $parts['scheme'] . '://' . $parts['host'];
  if (!empty($parts['port'])) {
    $origin .= ':' . $parts['port'];
  }
  return $origin;
}

function oauth_allowed_return(string $origin): bool {
  $parts = parse_url($origin);
  if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
    return false;
  }
  if (!empty($parts['user']) || !empty($parts['pass']) || !empty($parts['path']) || !empty($parts['query'])) {
    return false;
  }
  if (oauth_origin_from($origin) !== $origin) {
    return false;
  }
  $local = ($parts['scheme'] === 'http' || $parts['scheme'] === 'https')
    && ($parts['host'] === 'localhost' || $parts['host'] === '127.0.0.1');
  if ($local) {
    return true;
  }
  return oauth_origin_from(oauth_web_app()) === $origin;
}

function oauth_fallback_origin(string $requested): string {
  if (oauth_allowed_return($requested)) {
    return $requested;
  }
  $origin = oauth_origin_from(oauth_web_app());
  return $origin !== '' ? $origin : 'http://localhost:5173';
}

function oauth_redirect_error(string $origin, string $message, string $intent): void {
  $url = $origin . '/?auth_error=' . rawurlencode(substr($message, 0, 180));
  $url .= '&intent=' . ($intent === 'signup' ? 'signup' : 'login');
  header('Location: ' . $url);
  exit;
}

function oauth_mutate(callable $mutator) {
  $path = __DIR__ . '/oauth-store.json';
  $handle = fopen($path, 'c+');
  if ($handle === false) {
    return null;
  }
  flock($handle, LOCK_EX);
  $raw = stream_get_contents($handle);
  $data = json_decode($raw ?: '', true);
  if (!is_array($data)) {
    $data = ['states' => [], 'tickets' => []];
  }
  $data['states'] = is_array($data['states'] ?? null) ? $data['states'] : [];
  $data['tickets'] = is_array($data['tickets'] ?? null) ? $data['tickets'] : [];
  $now = time();
  foreach (['states', 'tickets'] as $bucket) {
    foreach ($data[$bucket] as $key => $item) {
      if (!is_array($item) || (int) ($item['expiresAt'] ?? 0) <= $now) {
        unset($data[$bucket][$key]);
      }
    }
  }
  $result = $mutator($data);
  rewind($handle);
  ftruncate($handle, 0);
  fwrite($handle, json_encode($data, JSON_UNESCAPED_UNICODE));
  fflush($handle);
  flock($handle, LOCK_UN);
  fclose($handle);
  return $result;
}

function oauth_http(string $method, string $url, array $headers, ?string $body): array {
  $ch = curl_init($url);
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_TIMEOUT => 20,
  ]);
  if ($body !== null) {
    curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
  }
  $raw = curl_exec($ch);
  $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
  curl_close($ch);
  $json = json_decode(is_string($raw) ? $raw : '', true);
  return ['status' => $status, 'json' => is_array($json) ? $json : []];
}

function oauth_jwt_payload(string $jwt): array {
  $parts = explode('.', $jwt);
  if (count($parts) < 2) {
    return [];
  }
  $padded = strtr($parts[1], '-_', '+/');
  $remainder = strlen($padded) % 4;
  if ($remainder) {
    $padded .= str_repeat('=', 4 - $remainder);
  }
  $json = base64_decode($padded, true);
  $data = json_decode(is_string($json) ? $json : '', true);
  return is_array($data) ? $data : [];
}

function oauth_start(string $provider): void {
  $intent = (($_GET['intent'] ?? '') === 'signup') ? 'signup' : 'login';
  $return = oauth_fallback_origin(isset($_GET['return']) ? (string) $_GET['return'] : '');
  $line = oauth_line_credentials();
  if ($provider === 'google') {
    oauth_redirect_error($return, 'ปิดการเข้าสู่ระบบด้วย Google ไว้ก่อน', $intent);
  }
  if ($provider === 'line' && ($line['id'] === '' || $line['secret'] === '')) {
    oauth_redirect_error($return, 'ยังไม่ได้ตั้งค่า LINE Login', $intent);
  }

  $state = bin2hex(random_bytes(24));
  oauth_mutate(function (array &$data) use ($state, $provider, $intent, $return) {
    $data['states'][$state] = [
      'provider' => $provider,
      'intent' => $intent,
      'returnOrigin' => $return,
      'expiresAt' => time() + 600,
    ];
    return true;
  });

  $redirectUri = oauth_public_base() . '/auth/' . $provider . '/callback';
  if ($provider === 'google') {
    $url = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
      'response_type' => 'code',
      'client_id' => oauth_value('googleClientId'),
      'redirect_uri' => $redirectUri,
      'scope' => 'openid email profile',
      'state' => $state,
      'prompt' => 'select_account',
    ]);
  } else {
    $url = 'https://access.line.me/oauth2/v2.1/authorize?' . http_build_query([
      'response_type' => 'code',
      'client_id' => $line['id'],
      'redirect_uri' => $redirectUri,
      'scope' => 'profile openid',
      'state' => $state,
    ]);
  }
  header('Location: ' . $url);
  exit;
}

function oauth_finish(string $provider): void {
  $stateId = isset($_GET['state']) ? (string) $_GET['state'] : '';
  $pending = null;
  oauth_mutate(function (array &$data) use ($stateId, &$pending) {
    if (isset($data['states'][$stateId])) {
      $pending = $data['states'][$stateId];
      unset($data['states'][$stateId]);
    }
    return true;
  });

  $return = is_array($pending) ? (string) ($pending['returnOrigin'] ?? '') : '';
  $return = oauth_fallback_origin($return);
  $intent = is_array($pending) && (($pending['intent'] ?? '') === 'signup') ? 'signup' : 'login';
  if (!is_array($pending) || ($pending['provider'] ?? '') !== $provider || (int) ($pending['expiresAt'] ?? 0) <= time()) {
    oauth_redirect_error($return, 'คำขอยืนยันตัวตนหมดอายุ ลองใหม่อีกครั้ง', $intent);
  }
  if (!empty($_GET['error'])) {
    oauth_redirect_error($return, 'ยกเลิกการยืนยันตัวตน หรือผู้ให้บริการปฏิเสธ', $intent);
  }
  $code = isset($_GET['code']) ? (string) $_GET['code'] : '';
  if ($code === '') {
    oauth_redirect_error($return, 'ไม่ได้รับรหัสยืนยันตัวตน', $intent);
  }

  $redirectUri = oauth_public_base() . '/auth/' . $provider . '/callback';
  try {
    $profile = $provider === 'google'
      ? oauth_exchange_google($code, $redirectUri)
      : oauth_exchange_line($code, $redirectUri);
  } catch (RuntimeException $error) {
    oauth_redirect_error($return, $error->getMessage(), $intent);
  }

  $ticket = bin2hex(random_bytes(24));
  oauth_mutate(function (array &$data) use ($ticket, $intent, $profile) {
    $data['tickets'][$ticket] = [
      'intent' => $intent,
      'profile' => $profile,
      'expiresAt' => time() + 300,
    ];
    return true;
  });
  header('Location: ' . $return . '/?auth_ticket=' . rawurlencode($ticket) . '&intent=' . $intent);
  exit;
}

function oauth_exchange_google(string $code, string $redirectUri): array {
  $body = http_build_query([
    'code' => $code,
    'client_id' => oauth_value('googleClientId'),
    'client_secret' => oauth_value('googleClientSecret'),
    'redirect_uri' => $redirectUri,
    'grant_type' => 'authorization_code',
  ]);
  $token = oauth_http('POST', 'https://oauth2.googleapis.com/token', [
    'Content-Type: application/x-www-form-urlencoded',
  ], $body);
  $access = (string) ($token['json']['access_token'] ?? '');
  if ($token['status'] < 200 || $token['status'] >= 300 || $access === '') {
    $message = (string) ($token['json']['error_description'] ?? 'Google ปฏิเสธการยืนยันตัวตน');
    throw new RuntimeException($message);
  }
  $profile = oauth_http('GET', 'https://www.googleapis.com/oauth2/v3/userinfo', [
    'Authorization: Bearer ' . $access,
  ], null);
  $sub = (string) ($profile['json']['sub'] ?? '');
  if ($profile['status'] < 200 || $profile['status'] >= 300 || $sub === '') {
    throw new RuntimeException('อ่านโปรไฟล์ Google ไม่สำเร็จ');
  }
  $email = (string) ($profile['json']['email'] ?? '');
  $name = (string) ($profile['json']['name'] ?? '');
  return [
    'provider' => 'google',
    'providerUserId' => $sub,
    'email' => $email !== '' ? $email : null,
    'name' => $name !== '' ? $name : ($email !== '' ? $email : 'ผู้ใช้ Google'),
    'pictureUrl' => (string) ($profile['json']['picture'] ?? '') ?: null,
    'linkLineBot' => false,
  ];
}

function oauth_exchange_line(string $code, string $redirectUri): array {
  $line = oauth_line_credentials();
  $body = http_build_query([
    'grant_type' => 'authorization_code',
    'code' => $code,
    'redirect_uri' => $redirectUri,
    'client_id' => $line['id'],
    'client_secret' => $line['secret'],
  ]);
  $token = oauth_http('POST', 'https://api.line.me/oauth2/v2.1/token', [
    'Content-Type: application/x-www-form-urlencoded',
  ], $body);
  $access = (string) ($token['json']['access_token'] ?? '');
  if ($token['status'] < 200 || $token['status'] >= 300 || $access === '') {
    $message = (string) ($token['json']['error_description'] ?? 'LINE ปฏิเสธการยืนยันตัวตน');
    throw new RuntimeException($message);
  }
  $profile = oauth_http('GET', 'https://api.line.me/v2/profile', [
    'Authorization: Bearer ' . $access,
  ], null);
  $userId = (string) ($profile['json']['userId'] ?? '');
  if ($profile['status'] < 200 || $profile['status'] >= 300 || $userId === '') {
    throw new RuntimeException('อ่านโปรไฟล์ LINE ไม่สำเร็จ');
  }
  $email = '';
  $idToken = (string) ($token['json']['id_token'] ?? '');
  if ($idToken !== '') {
    $claims = oauth_jwt_payload($idToken);
    $email = (string) ($claims['email'] ?? '');
  }
  $name = (string) ($profile['json']['displayName'] ?? '');
  $loginId = oauth_value('lineLoginChannelId') !== '' ? oauth_value('lineLoginChannelId') : oauth_value('lineChannelId');
  return [
    'provider' => 'line',
    'providerUserId' => $userId,
    'email' => $email !== '' ? $email : null,
    'name' => $name !== '' ? $name : 'ผู้ใช้ LINE',
    'pictureUrl' => (string) ($profile['json']['pictureUrl'] ?? '') ?: null,
    'linkLineBot' => $loginId !== '' && $loginId === oauth_value('lineChannelId'),
  ];
}

function oauth_take_ticket(string $id): ?array {
  $ticket = null;
  oauth_mutate(function (array &$data) use ($id, &$ticket) {
    if (isset($data['tickets'][$id]) && is_array($data['tickets'][$id])) {
      $ticket = $data['tickets'][$id];
      unset($data['tickets'][$id]);
    }
    return true;
  });
  if (!is_array($ticket) || (int) ($ticket['expiresAt'] ?? 0) <= time()) {
    return null;
  }
  return $ticket;
}
