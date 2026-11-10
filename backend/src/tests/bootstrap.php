<?php

declare(strict_types=1);

$readEnvironment = static function (string $name): ?string {
    if (array_key_exists($name, $_SERVER)) {
        return (string) $_SERVER[$name];
    }

    $value = getenv($name);

    if ($value !== false) {
        return $value;
    }

    return $_ENV[$name] ?? null;
};

$expected = [
    'APP_ENV' => 'testing',
    'DB_CONNECTION' => 'sqlite',
    'DB_DATABASE' => ':memory:',
    'DB_URL' => '',
    'CACHE_STORE' => 'array',
    'SESSION_DRIVER' => 'array',
    'QUEUE_CONNECTION' => 'sync',
    'MAIL_MAILER' => 'array',
];

$failures = [];

foreach ($expected as $name => $expectedValue) {
    $actualValue = $readEnvironment($name);

    if ($actualValue !== $expectedValue) {
        $failures[] = sprintf(
            '%s expected %s, got %s',
            $name,
            var_export($expectedValue, true),
            var_export($actualValue, true),
        );
    }
}

if ($failures !== []) {
    fwrite(
        STDERR,
        "TEST ENVIRONMENT PREFLIGHT FAILED\n" . implode("\n", $failures) . "\n",
    );
    exit(1);
}

require dirname(__DIR__) . '/vendor/autoload.php';
